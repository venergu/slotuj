ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'client';

ALTER TABLE "visits" ADD COLUMN "client_id" TEXT;

CREATE INDEX "visits_client_id_idx" ON "visits"("client_id");

ALTER TABLE "visits" ADD CONSTRAINT "visits_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
