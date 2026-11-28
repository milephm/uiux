-- Several staff accounts: when each last signed in, and who decided each tour request.
ALTER TABLE admins ADD COLUMN last_sign_in TEXT NULL;
ALTER TABLE bookings ADD COLUMN resolved_by TEXT NULL;

-- FR-35: a vendor asks to be listed; the association approves (which creates an unlisted stall) or rejects.
CREATE TABLE registrations (
  id TEXT PRIMARY KEY,
  stall_name TEXT,
  owner_name TEXT,
  phone TEXT,
  address TEXT,
  food_kind TEXT,
  hours TEXT,
  allow_owner_photos INTEGER,
  status TEXT,
  reject_reason TEXT NULL,
  stall_id TEXT NULL,
  created_at TEXT,
  resolved_at TEXT NULL,
  resolved_by TEXT NULL
);
