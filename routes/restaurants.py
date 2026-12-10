
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from routes.auth import require_customer
from services.recommendation import recommend
from services.swipe_limit import remaining
from models.restaurant import Restaurant
from schemas.restaurant import RestaurantResponse


# Groups related API endpoints under one URL prefix.
router = APIRouter(
    prefix="/restaurants",
    tags=["Restaurants"]
)


# --------------------------------------------------
# GET ALL RESTAURANTS
# --------------------------------------------------

@router.get("/", response_model=list[RestaurantResponse])
# Lists restaurants, optionally narrowing results by cuisine and price range.
def get_restaurants(
    cuisine: str | None = None,
    price_range: str | None = None,
    db: Session = Depends(get_db)
):

    # Start with all restaurants; filters below narrow the results.
    query = db.query(Restaurant)

    if cuisine:
        query = query.filter(
            Restaurant.cuisine == cuisine
        )

    if price_range:
        query = query.filter(
            Restaurant.price_range == price_range
        )

    restaurants = query.all()

    return restaurants


# --------------------------------------------------
# GET RESTAURANT BY ID
# --------------------------------------------------

@router.get('/recommended')
def recommended(db: Session = Depends(get_db), user: User = Depends(require_customer)):
    return [dict(RestaurantResponse.model_validate(r).model_dump(), review_count=n, sponsored=p, score=round(score, 4)) for r,n,p,score in recommend(db, user.user_id, remaining(db, user.user_id))]


@router.get("/{restaurant_id}", response_model=RestaurantResponse)
# Looks up one restaurant by its unique ID or returns 404 if missing.
def get_restaurant(
    restaurant_id: int,
    db: Session = Depends(get_db)
):

    restaurant = db.query(Restaurant).filter(
        Restaurant.restaurant_id == restaurant_id
    ).first()

    if restaurant is None:
        raise HTTPException(
            status_code=404,
            detail="Restaurant not found"
        )

    return restaurant

from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from models.community import ClosureReport
from schemas.restaurant import RestaurantCreate

@router.post('/', response_model=RestaurantResponse, status_code=201)
def add_restaurant(data: RestaurantCreate, db: Session = Depends(get_db), user: User = Depends(require_customer)):
    duplicate = db.query(Restaurant).filter(
        func.lower(Restaurant.name) == data.name.lower(),
        func.lower(Restaurant.location) == data.location.lower()
    ).first()
    if duplicate:
        raise HTTPException(409, 'A restaurant with this name and address already exists')
    restaurant = Restaurant(**data.model_dump(), owner_id=None)
    db.add(restaurant)
    db.commit()
    db.refresh(restaurant)
    return restaurant

@router.post('/{restaurant_id}/closure-report')
def report_closure(restaurant_id: int, db: Session = Depends(get_db), user: User = Depends(require_customer)):
    if not db.get(Restaurant, restaurant_id):
        raise HTTPException(404, 'Restaurant not found')
    key = (restaurant_id, user.user_id)
    already = db.get(ClosureReport, key) is not None
    if not already:
        db.add(ClosureReport(restaurant_id=restaurant_id, user_id=user.user_id))
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            if not db.get(ClosureReport, key):
                raise
            already = True
    count = db.query(ClosureReport).filter_by(restaurant_id=restaurant_id).count()
    return {'closure_report_count': count, 'might_be_out_of_business': count >= 5, 'already_reported': already}
