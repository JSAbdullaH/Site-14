-- The IndoorAtlas location whose floor plans the live map draws for this site. NULL: none.
ALTER TABLE "sites" ADD COLUMN "indooratlas_venue_id" VARCHAR(64);
