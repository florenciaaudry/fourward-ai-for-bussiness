CREATE TABLE visitor_sessions (
  session_id TEXT PRIMARY KEY NOT NULL,
  preferences_json TEXT NOT NULL,
  favorites_json TEXT NOT NULL,
  bookings_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
