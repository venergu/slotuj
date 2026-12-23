ALTER TABLE "visits"
ADD COLUMN "cancelled_at" TIMESTAMPTZ,
ADD COLUMN "refunded_at" TIMESTAMPTZ;

ALTER TABLE "visits"
DROP CONSTRAINT "visits_no_overlap",
ADD CONSTRAINT "visits_no_overlap" EXCLUDE USING gist (
  "staff_id" WITH =,
  "date" WITH =,
  int4range("start_minute", "end_minute" + "pause_after") WITH &&
) WHERE ("cancelled_at" IS NULL);
