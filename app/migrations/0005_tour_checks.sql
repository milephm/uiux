-- Before a tour group is confirmed, the association asks each stop whether it can serve the group and still keep
-- the portions its regulars come for (H7). One row per question; `answer` is 'yes', 'no' or NULL while waiting.
CREATE TABLE tour_checks (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  stall_id TEXT NOT NULL,
  asked_at TEXT NOT NULL,
  answer TEXT NULL,
  answered_at TEXT NULL
);
CREATE INDEX tour_checks_by_stall ON tour_checks (stall_id, answer);
CREATE INDEX tour_checks_by_booking ON tour_checks (booking_id);
