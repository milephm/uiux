-- Two roles in the back office (Phase 3). A manager ('manager') also manages the accounts, edits the tour and resets
-- the demo data; staff ('staff') do the daily work. The first account, hoi, becomes the manager.
ALTER TABLE admins ADD COLUMN role TEXT NOT NULL DEFAULT 'staff';
UPDATE admins SET role = 'manager' WHERE username = 'hoi';
-- What was changed in the back office, by whom and when. Kept by "Đặt lại dữ liệu mẫu", like the accounts.
CREATE TABLE audit_log (
  id TEXT PRIMARY KEY,
  at TEXT NOT NULL,
  username TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NULL,
  detail TEXT NULL
);
CREATE INDEX audit_log_by_at ON audit_log (at);
