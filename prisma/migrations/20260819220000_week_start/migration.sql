-- Lets a viewer start the week on شنبه (Saturday) regardless of which calendar
-- they use. Nullable on purpose: NULL means "follow the calendar's own
-- convention", which is different from any explicit choice.
ALTER TABLE "User" ADD COLUMN "weekStart" INTEGER;
