-- Enforce "5+ portfolio photos required" for the satisfaction guarantee at
-- the database level. The application code already checks the count, but
-- the check-then-update pattern is racy: a provider could delete photos
-- between the count check and the UPDATE and end up with the guarantee
-- active despite fewer than 5 photos.
--
-- A trigger that fires whenever `satisfaction_guarantee_active` transitions
-- to true closes the race because Postgres evaluates it inside the same
-- transaction as the UPDATE — no intervening DELETE can slip through.

CREATE OR REPLACE FUNCTION enforce_guarantee_photo_minimum()
RETURNS TRIGGER AS $$
DECLARE
  photo_count integer;
BEGIN
  -- Only care about transitions from inactive → active. Flipping off or
  -- staying active is fine.
  IF NEW.satisfaction_guarantee_active = true
     AND (OLD.satisfaction_guarantee_active IS DISTINCT FROM true) THEN

    SELECT COUNT(*) INTO photo_count
    FROM portfolio_photos
    WHERE provider_id = NEW.id;

    IF photo_count < 5 THEN
      RAISE EXCEPTION
        'Provider must have at least 5 portfolio photos to enable the satisfaction guarantee (currently has %).',
        photo_count
      USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_guarantee_photo_minimum ON providers;

CREATE TRIGGER trg_enforce_guarantee_photo_minimum
  BEFORE UPDATE ON providers
  FOR EACH ROW
  EXECUTE FUNCTION enforce_guarantee_photo_minimum();
