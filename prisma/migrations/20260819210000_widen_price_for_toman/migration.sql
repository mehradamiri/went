-- Toman prices run into the millions, and DECIMAL(10,2) caps out at
-- 99,999,999.99. Widening to DECIMAL(14,2) allows up to 999,999,999,999.99.
-- Widening a numeric column is a metadata-only change: no row is rewritten and
-- no existing value can fail to fit.
ALTER TABLE "Pack" ALTER COLUMN "price" TYPE DECIMAL(14,2);
