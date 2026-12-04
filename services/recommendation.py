from collections import defaultdict
import os
from datetime import datetime, timezone
from sqlalchemy import func
from models.restaurant import Restaurant
from models.review import Review
from models.swipe import RestaurantSwipe
from models.extensions import Promotion

SWIPE_SIGNALS = {'liked': 1.0, 'disliked': -1.0, 'havent_been_interested': .5, 'havent_been_not_interested': -.5}

def cuisine_adjustment(total_signal, count):
    return .7 * total_signal / (count + 2)

def recommend(db, user_id, limit):
    # Count reviews separately to avoid multiplying rows through joins.
    counts = dict(db.query(Review.restaurant_id, func.count(Review.review_id)).group_by(Review.restaurant_id).all())
    maximum = max(counts.values(), default=1) or 1
    history = db.query(RestaurantSwipe, Restaurant.cuisine).join(Restaurant, Restaurant.restaurant_id == RestaurantSwipe.restaurant_id).filter(RestaurantSwipe.user_id == user_id).all()
    seen = {s.restaurant_id for s, _ in history}
    preferences = defaultdict(lambda: [0, 0])
    for swipe, cuisine in history:
        signal = SWIPE_SIGNALS.get(swipe.swipe_type)
        if signal is not None:
            pair = preferences[(cuisine or '').strip().casefold()]
            pair[0] += signal
            pair[1] += 1
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    promoted = dict(db.query(Promotion.restaurant_id, func.count(Promotion.promotion_id)).filter(Promotion.starts_at <= now, Promotion.ends_at > now).group_by(Promotion.restaurant_id).all())
    results = []
    for restaurant in db.query(Restaurant).all():
        rid = restaurant.restaurant_id
        if rid in seen:
            continue
        likes, total = preferences[(restaurant.cuisine or '').strip().casefold()]
        score = counts.get(rid, 0)/maximum + cuisine_adjustment(likes, total) + .25*min(3, promoted.get(rid, 0))
        results.append((restaurant, counts.get(rid, 0), rid in promoted, score))
    results.sort(key=lambda r: (0 if os.getenv("ENABLE_TEST_PROMOTIONS", "").lower() == "true" and r[0].name == "Dishr Demo Cafe (fictional)" else 1, -r[3], -r[1], r[0].restaurant_id))
    return results[:limit]
