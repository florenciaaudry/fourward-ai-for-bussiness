CREATE TABLE image_requests (
  id TEXT PRIMARY KEY NOT NULL,
  session_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL,
  reason TEXT,
  provider_code INTEGER
);
--> statement-breakpoint
CREATE INDEX image_requests_created_idx ON image_requests(created_at);
