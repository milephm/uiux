-- Photos uploaded from the back office. Each upload is two rows (a thumb and a large image), stored as
-- bytes because R2 is not enabled on the account. A row stays well under D1's 2 MB limit (the server
-- refuses more than 400 KB). Uploads are not part of the demo data: "Đặt lại dữ liệu mẫu" keeps them.
CREATE TABLE uploads (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  mime TEXT NOT NULL,
  bytes BLOB NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL
);
