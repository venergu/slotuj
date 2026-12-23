-- CreateEnum
CREATE TYPE "staff_id" AS ENUM ('kuba', 'marta', 'igor');

-- CreateEnum
CREATE TYPE "service_id" AS ENUM ('cut', 'cutAndBeard', 'beardTrim', 'shave', 'kidsCut');

-- CreateTable
CREATE TABLE "visits" (
    "id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "staff_id" "staff_id" NOT NULL,
    "service_id" "service_id" NOT NULL,
    "start_minute" INTEGER NOT NULL,
    "end_minute" INTEGER NOT NULL,
    "client_name" TEXT,
    "client_email" TEXT,
    "deposit_paid" BOOLEAN NOT NULL DEFAULT false,
    "held_until" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "visits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "visits_date_staff_id_idx" ON "visits"("date", "staff_id");
