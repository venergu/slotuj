ALTER TABLE "salons" ADD COLUMN "published_at" TIMESTAMPTZ;

UPDATE "salons" SET "published_at" = "created_at";

ALTER TABLE "staff" ADD COLUMN "left_on" DATE;

ALTER TABLE "users" ADD COLUMN "shared" BOOLEAN NOT NULL DEFAULT false;

UPDATE "users" SET "shared" = true WHERE "role" <> 'client';
