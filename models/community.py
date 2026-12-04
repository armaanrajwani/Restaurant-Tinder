from sqlalchemy import Column, Integer, ForeignKey, TIMESTAMP, text
from database import Base

class ClosureReport(Base):
    __tablename__ = 'restaurant_closure_reports'
    restaurant_id = Column(Integer, ForeignKey('restaurants.restaurant_id', ondelete='CASCADE'), primary_key=True)
    user_id = Column(Integer, ForeignKey('customers.user_id', ondelete='CASCADE'), primary_key=True)
    created_at = Column(TIMESTAMP, server_default=text('CURRENT_TIMESTAMP'))
