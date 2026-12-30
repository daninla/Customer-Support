-- The default collation of the Alpine image puts every capital letter before every small one.
-- An ICU collation sorts alphabetically; it is deterministic, so that ILIKE search still works.
ALTER TABLE "Ticket" ALTER COLUMN "title" SET DATA TYPE TEXT COLLATE "und-x-icu";
