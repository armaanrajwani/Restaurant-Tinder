"""Destructive LOCAL demo reset; preserves restaurant catalog."""
from sqlalchemy import text
from database import SessionLocal
from models.user import User
from models.extensions import Customer, RestaurantOwner
from models.restaurant import Restaurant
from models.community import ClosureReport
from services.auth_service import hash_password

EMAIL = 'demo.owner@dishr.ca'
PASSWORD = 'DishrDemo2026!'
if __name__ == '__main__':
    if input('Delete ALL accounts and their activity in dishr_test? Type RESET DEMO: ') != 'RESET DEMO':
        raise SystemExit('Cancelled.')
    with SessionLocal() as db, db.begin():
        owner_restaurant = db.query(Restaurant).filter_by(name='The Brooklyn Warehouse').first()
        if not owner_restaurant:
            raise SystemExit('Expected The Brooklyn Warehouse in catalog; no changes made.')
        db.execute(text('UPDATE restaurants SET owner_id=NULL'))
        for table in ('restaurant_closure_reports','restaurant_promotions','daily_swipe_usage','restaurant_swipes','saved_restaurants','reviews','user_preferences','customers','restaurant_owners','users'):
            db.execute(text(f'DELETE FROM {table}'))
        owner = User(username='Demo Owner', email=EMAIL, password_hash=hash_password(PASSWORD))
        db.add(owner); db.flush()
        db.add(RestaurantOwner(user_id=owner.user_id,business_name=owner_restaurant.name)); db.flush()
        owner_restaurant.owner_id=owner.user_id
        target = db.query(Restaurant).filter_by(name='Dishr Demo Cafe (fictional)').first()
        if not target:
            target=Restaurant(name='Dishr Demo Cafe (fictional)', cuisine='Cafe', price_range='$$', location='Demo listing, Halifax', description='Fictional listing for classroom closure-report demonstration.')
            db.add(target); db.flush()
        for i in range(1,5):
            user=User(username=f'Demo Reporter {i}',email=f'demo.reporter{i}@dishr.ca',password_hash=hash_password(__import__('secrets').token_urlsafe(32)))
            db.add(user); db.flush(); db.add(Customer(user_id=user.user_id)); db.flush()
            db.add(ClosureReport(restaurant_id=target.restaurant_id,user_id=user.user_id))
        target_id=target.restaurant_id
    print(f'Owner: {EMAIL} / {PASSWORD}')
    print(f'Closure demo: Dishr Demo Cafe (fictional), ID {target_id}, four reports. Register a fresh customer for report five.')
