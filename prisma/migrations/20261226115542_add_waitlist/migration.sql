CREATE TYPE "day_part" AS ENUM ('any', 'morning', 'afternoon', 'evening');

CREATE TABLE "waits" (
    "id" UUID NOT NULL,
    "client_id" TEXT NOT NULL,
    "service_id" TEXT NOT NULL,
    "staff_id" TEXT,
    "date" DATE NOT NULL,
    "part" "day_part" NOT NULL,
    "told" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "waits_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "waits_service_id_idx" ON "waits"("service_id");

CREATE UNIQUE INDEX "waits_client_id_service_id_date_part_key" ON "waits"("client_id", "service_id", "date", "part");

ALTER TABLE "waits" ADD CONSTRAINT "waits_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "waits" ADD CONSTRAINT "waits_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "waits" ADD CONSTRAINT "waits_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;
