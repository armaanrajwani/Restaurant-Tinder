"""Local demo only: create a test owner for restaurant 46, without replacing owners."""
import os
from sqlalchemy import select
from database import SessionLocal
from models.user import User
from models.restaurant import Restaurant
from models.extensions import RestaurantOwner
from services.auth_service import hash_password

EMAIL = 'demo.owner@dishr.ca'
PASSWORD = 'DishrDemo2026!'
if os.getenv('ENABLE_TEST_PROMOTIONS') != 'true':
    raise SystemExit('Enable test promotions in .env first.')
with SessionLocal() as db, db.begin():
    restaurant = db.execute(select(Restaurant).where(Restaurant.restaurant_id == 46).with_for_update()).scalar_one_or_none()
    if not restaurant or restaurant.name != 'The Brooklyn Warehouse':
        raise SystemExit('Expected seeded restaurant 46 (The Brooklyn Warehouse). Use create_owner.py for another restaurant.')
    user = db.query(User).filter_by(email=EMAIL).first()
    if user:
        if restaurant.owner_id != user.user_id or not db.get(RestaurantOwner, user.user_id):
            raise SystemExit('Demo email already used by another account; no changes made.')
        user.password_hash = hash_password(PASSWORD)
    else:
        if restaurant.owner_id is not None:
            raise SystemExit('Restaurant already owned; no changes made.')
        user = User(username='Demo Owner', email=EMAIL, password_hash=hash_password(PASSWORD))
        db.add(user); db.flush()
        db.add(RestaurantOwner(user_id=user.user_id, business_name=restaurant.name)); db.flush()
        restaurant.owner_id = user.user_id
print(f'Demo owner ready: {EMAIL} / {PASSWORD}; restaurant 46')
