USE dishr_test;
CREATE TABLE IF NOT EXISTS restaurant_closure_reports (
    restaurant_id INT NOT NULL,
    user_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (restaurant_id, user_id),
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES customers(user_id) ON DELETE CASCADE
);
