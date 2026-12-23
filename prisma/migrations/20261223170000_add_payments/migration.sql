ALTER TABLE "visits" ADD COLUMN "payment_id" TEXT;

CREATE UNIQUE INDEX "visits_payment_id_key" ON "visits"("payment_id");
