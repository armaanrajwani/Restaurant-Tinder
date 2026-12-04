"""Run from project root: python -m unittest discover -s tests"""
import os
import unittest
os.environ.setdefault('MYSQL_PASSWORD', 'unused-test-password')
os.environ.setdefault('JWT_SECRET', 'unused-test-secret')
import main
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from database import Base
from models.restaurant import Restaurant
from models.user import User
from models.extensions import Customer
from routes.restaurants import report_closure, add_restaurant
from routes.achievements import achievements
from schemas.restaurant import RestaurantCreate, RestaurantResponse
from services.moderation import contains_profanity
from fastapi import HTTPException

class CommunityTests(unittest.TestCase):
    def test_filter(self):
        self.assertTrue(contains_profanity('SHIT!'))
        self.assertFalse(contains_profanity('classy restaurant'))

    def test_reports_and_submission(self):
        engine = create_engine('sqlite://')
        Base.metadata.create_all(engine)
        with Session(engine) as db:
            for i in range(1,6):
                db.add(User(user_id=i, username=str(i), email=f'{i}@example.com', password_hash='x'))
                db.add(Customer(user_id=i))
            db.commit()
            user = db.get(User,1)
            data = RestaurantCreate(name='Test', cuisine='Pizza', price_range='$', location='Test address')
            rid = add_restaurant(data,db,user).restaurant_id
            with self.assertRaises(HTTPException): add_restaurant(data,db,user)
            for i in range(1,6):
                result = report_closure(rid,db,db.get(User,i))
                self.assertEqual(result['might_be_out_of_business'], i==5)
            self.assertEqual(report_closure(rid,db,user)['closure_report_count'],5)
            db.expire_all()
            self.assertTrue(RestaurantResponse.model_validate(db.get(Restaurant,rid)).might_be_out_of_business)
            self.assertEqual(achievements(db,user)[0]['progress'],0)
        engine.dispose()
