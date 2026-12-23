CREATE TYPE "salon_category" AS ENUM ('barber', 'hairdresser', 'beauty', 'nails', 'massage');

CREATE TABLE "salons" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "salon_category" NOT NULL,
    "street" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "about" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "salons_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "staff" (
    "id" TEXT NOT NULL,
    "salon_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "position" SERIAL NOT NULL,
    "pause_start" INTEGER,
    "pause_end" INTEGER,

    CONSTRAINT "staff_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "staff_salon_id_fkey" FOREIGN KEY ("salon_id") REFERENCES "salons"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "staff_salon_id_idx" ON "staff"("salon_id");

CREATE TABLE "usual_shifts" (
    "staff_id" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "start_minute" INTEGER NOT NULL,
    "end_minute" INTEGER NOT NULL,

    CONSTRAINT "usual_shifts_pkey" PRIMARY KEY ("staff_id", "weekday"),
    CONSTRAINT "usual_shifts_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

INSERT INTO "salons" ("id", "name", "category", "street", "city", "about")
SELECT 'zaklad-brzytwa', 'Zakład Brzytwa', 'barber', 'ul. Długa 14', 'Gdańsk', 'Klasyczny barber na Głównym Mieście. Strzyżenie, broda i golenie brzytwą na gorący ręcznik.'
WHERE EXISTS (SELECT 1 FROM "services") OR EXISTS (SELECT 1 FROM "users" WHERE "role" <> 'client');

INSERT INTO "staff" ("id", "salon_id", "name", "position", "pause_start", "pause_end")
SELECT "known"."id", "salons"."id", "known"."name", "known"."position", "known"."pause_start", "known"."pause_end"
FROM "salons"
CROSS JOIN (
  VALUES
    ('kuba', 'Kuba Wrona', 1, 780, 810),
    ('marta', 'Marta Lis', 2, 780, 810),
    ('igor', 'Igor Sowa', 3, 840, 870)
) AS known ("id", "name", "position", "pause_start", "pause_end");

SELECT setval(pg_get_serial_sequence('staff', 'position'), 3);

INSERT INTO "usual_shifts" ("staff_id", "weekday", "start_minute", "end_minute")
SELECT "known"."staff_id", "known"."weekday", "known"."start_hour" * 60, "known"."end_hour" * 60
FROM (
  VALUES
    ('kuba', 1, 10, 18), ('kuba', 3, 10, 19), ('kuba', 4, 10, 19), ('kuba', 5, 10, 19), ('kuba', 6, 10, 15),
    ('marta', 1, 10, 19), ('marta', 2, 10, 19), ('marta', 3, 10, 19), ('marta', 5, 11, 19), ('marta', 6, 10, 15),
    ('igor', 2, 11, 19), ('igor', 3, 11, 19), ('igor', 4, 10, 18), ('igor', 5, 10, 19)
) AS known ("staff_id", "weekday", "start_hour", "end_hour")
JOIN "staff" ON "staff"."id" = "known"."staff_id";

ALTER TABLE "services"
ADD COLUMN "salon_id" TEXT,
ALTER COLUMN "staff" TYPE TEXT[] USING "staff"::TEXT[];

UPDATE "services" SET "salon_id" = 'zaklad-brzytwa';

ALTER TABLE "services"
ALTER COLUMN "salon_id" SET NOT NULL,
ADD CONSTRAINT "services_salon_id_fkey" FOREIGN KEY ("salon_id") REFERENCES "salons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "services_salon_id_idx" ON "services"("salon_id");

DELETE FROM "opening_hours" WHERE NOT EXISTS (SELECT 1 FROM "salons");

ALTER TABLE "opening_hours" ADD COLUMN "salon_id" TEXT;

UPDATE "opening_hours" SET "salon_id" = 'zaklad-brzytwa';

ALTER TABLE "opening_hours"
DROP CONSTRAINT "opening_hours_pkey",
ALTER COLUMN "salon_id" SET NOT NULL,
ADD CONSTRAINT "opening_hours_pkey" PRIMARY KEY ("salon_id", "day"),
ADD CONSTRAINT "opening_hours_salon_id_fkey" FOREIGN KEY ("salon_id") REFERENCES "salons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "shift_changes"
ALTER COLUMN "staff_id" TYPE TEXT USING "staff_id"::TEXT,
ADD CONSTRAINT "shift_changes_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "leaves"
ALTER COLUMN "staff_id" TYPE TEXT USING "staff_id"::TEXT,
ADD CONSTRAINT "leaves_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "visits" DROP CONSTRAINT "visits_no_overlap";

ALTER TABLE "visits"
ALTER COLUMN "staff_id" TYPE TEXT USING "staff_id"::TEXT,
ADD CONSTRAINT "visits_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "visits"
ADD CONSTRAINT "visits_no_overlap" EXCLUDE USING gist (
  "staff_id" WITH =,
  "date" WITH =,
  int4range("start_minute", "end_minute" + "pause_after") WITH &&
);

ALTER TABLE "users"
ADD COLUMN "salon_id" TEXT,
ALTER COLUMN "staff_id" TYPE TEXT USING "staff_id"::TEXT;

UPDATE "users" SET "salon_id" = 'zaklad-brzytwa' WHERE "role" <> 'client';

ALTER TABLE "users"
ADD CONSTRAINT "users_salon_id_fkey" FOREIGN KEY ("salon_id") REFERENCES "salons"("id") ON DELETE SET NULL ON UPDATE CASCADE,
ADD CONSTRAINT "users_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;

DROP TYPE "staff_id";
