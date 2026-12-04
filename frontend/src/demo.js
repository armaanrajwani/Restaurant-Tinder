export const demoRestaurants = [
  [1, 'Juniper & Salt', 'Seafood', '$$$', 'Halifax Waterfront', 'A cozy waterfront table for Atlantic seafood, seasonal sides, and long dinners with friends.', 'cover'],
  [2, 'Little Fig', 'Italian', '$$', 'North End, Halifax', 'Handmade pasta, wood-fired pizza, and a relaxed dining room.', 'pizza'],
  [3, 'Marigold Kitchen', 'Indian', '$$', 'South End, Halifax', 'Comforting curries, smoky tandoor dishes, and bright vegetarian plates.', 'indian'],
  [4, 'Nori House', 'Japanese', '$$', 'Downtown Halifax', 'Sushi rolls and Japanese small plates made for sharing.', 'sushi'],
  [5, 'Sunday Table', 'Canadian', '$', 'West End, Halifax', 'An easygoing brunch spot for slow mornings and good coffee.', 'brunch'],
  [6, 'Mesa Verde', 'Mexican', '$$', 'North End, Halifax', 'Fresh tacos, vibrant salsas, and plenty of lime.', 'tacos'],
].map(([restaurant_id, name, cuisine, price_range, location, description, image]) => ({
  restaurant_id, name, cuisine, price_range, location, description, image_url: `/photos/${image}.jpg`,
}));

export const swipeLabels = { liked: 'Liked', disliked: 'Disliked', havent_been_interested: 'Haven’t been, but interested', havent_been_not_interested: 'Haven’t been, not interested', havent_been: 'Haven’t been (legacy)' };
