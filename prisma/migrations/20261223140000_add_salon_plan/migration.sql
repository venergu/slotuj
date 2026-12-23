CREATE TYPE "day_kind" AS ENUM ('weekdays', 'saturday', 'sunday');

CREATE TYPE "leave_status" AS ENUM ('pending', 'approved', 'rejected');

CREATE TABLE "services" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL,
    "price" INTEGER NOT NULL,
    "deposit" INTEGER NOT NULL,
    "pause_after" INTEGER NOT NULL DEFAULT 0,
    "staff" "staff_id"[],
    "online" BOOLEAN NOT NULL DEFAULT false,
    "position" SERIAL NOT NULL,
    "archived_at" TIMESTAMPTZ,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "shift_changes" (
    "staff_id" "staff_id" NOT NULL,
    "date" DATE NOT NULL,
    "start_minute" INTEGER,
    "end_minute" INTEGER,

    CONSTRAINT "shift_changes_pkey" PRIMARY KEY ("staff_id", "date")
);

CREATE TABLE "opening_hours" (
    "day" "day_kind" NOT NULL,
    "start_minute" INTEGER,
    "end_minute" INTEGER,

    CONSTRAINT "opening_hours_pkey" PRIMARY KEY ("day")
);

CREATE TABLE "leaves" (
    "id" UUID NOT NULL,
    "staff_id" "staff_id" NOT NULL,
    "first_day" DATE NOT NULL,
    "last_day" DATE NOT NULL,
    "status" "leave_status" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "leaves_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "leaves_staff_id_idx" ON "leaves"("staff_id");

INSERT INTO "services" ("id", "name", "minutes", "price", "deposit", "staff", "online")
SELECT "id", "name", "minutes", "price", "deposit", '{kuba,marta,igor}', true
FROM (
  VALUES
    (1, 'cut', 'Strzyżenie męskie', 45, 90, 20),
    (2, 'cutAndBeard', 'Strzyżenie i broda', 75, 140, 30),
    (3, 'beardTrim', 'Trymowanie brody', 30, 60, 20),
    (4, 'shave', 'Golenie brzytwą', 45, 80, 20),
    (5, 'kidsCut', 'Strzyżenie dziecka', 30, 70, 20)
) AS known ("place", "id", "name", "minutes", "price", "deposit")
WHERE EXISTS (SELECT 1 FROM "visits")
ORDER BY "place";

ALTER TABLE "visits"
ALTER COLUMN "service_id" TYPE TEXT USING "service_id"::TEXT,
ADD COLUMN "service_name" TEXT,
ADD COLUMN "price" INTEGER,
ADD COLUMN "deposit" INTEGER,
ADD COLUMN "pause_after" INTEGER NOT NULL DEFAULT 0;

UPDATE "visits"
SET
  "service_name" = "services"."name",
  "price" = "services"."price",
  "deposit" = "services"."deposit"
FROM "services"
WHERE "services"."id" = "visits"."service_id";

ALTER TABLE "visits"
ALTER COLUMN "service_name" SET NOT NULL,
ALTER COLUMN "price" SET NOT NULL,
ALTER COLUMN "deposit" SET NOT NULL,
ADD CONSTRAINT "visits_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
DROP CONSTRAINT "visits_no_overlap",
ADD CONSTRAINT "visits_no_overlap" EXCLUDE USING gist (
  "staff_id" WITH =,
  "date" WITH =,
  int4range("start_minute", "end_minute" + "pause_after") WITH &&
);

DROP TYPE "service_id";
