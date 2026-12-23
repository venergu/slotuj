CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "visits"
ADD CONSTRAINT "visits_no_overlap"
EXCLUDE USING gist (
  "staff_id" WITH =,
  "date" WITH =,
  int4range("start_minute", "end_minute") WITH &&
);
