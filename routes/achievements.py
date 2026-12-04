from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session
from database import get_db
from routes.auth import require_customer
from models.user import User
from models.swipe import RestaurantSwipe
from models.review import Review

router = APIRouter(prefix='/achievements', tags=['Achievements'])

@router.get('/me')
def achievements(db: Session = Depends(get_db), user: User = Depends(require_customer)):
    swipes = db.query(func.count(func.distinct(RestaurantSwipe.restaurant_id))).filter_by(user_id=user.user_id).scalar()
    reviews = db.query(func.count(func.distinct(Review.restaurant_id))).filter_by(user_id=user.user_id).scalar()
    return [dict(name=name, description=description, progress=count, target=target, earned=count >= target)
            for name, description, count, target in [('Food Explorer', 'Swipe on 10 different restaurants', swipes, 10), ('Food Critic', 'Review 5 different restaurants', reviews, 5)]]
