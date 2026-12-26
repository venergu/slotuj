ALTER TABLE "visits" ADD COLUMN     "visitor" TEXT;

CREATE INDEX "visits_visitor_idx" ON "visits"("visitor");
