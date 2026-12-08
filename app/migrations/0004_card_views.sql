-- How many times visitors opened the order card for a stall, per day (Vietnam date). Counts only: nothing about who.
CREATE TABLE card_views (day TEXT, stall_id TEXT, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, stall_id));
