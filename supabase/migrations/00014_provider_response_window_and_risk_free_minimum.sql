-- Provider-controlled booking response window and 3-photo Risk-Free minimum.

ALTER TABLE providers
  ADD COLUMN IF NOT EXISTS booking_response_window_hours SMALLINT NOT NULL DEFAULT 24;

ALTER TABLE providers
  DROP CONSTRAINT IF EXISTS providers_booking_response_window_hours_check;

ALTER TABLE providers
  ADD CONSTRAINT providers_booking_response_window_hours_check
  CHECK (booking_response_window_hours IN (6, 12, 24, 48));

COMMENT ON COLUMN providers.booking_response_window_hours IS
  'How long a pending booking request stays open before auto-cancel. Providers choose from 6, 12, 24, or 48 hours.';

CREATE OR REPLACE FUNCTION enforce_guarantee_photo_minimum()
RETURNS TRIGGER AS $$
DECLARE
  photo_count integer;
BEGIN
  IF NEW.satisfaction_guarantee_active = true
     AND (OLD.satisfaction_guarantee_active IS DISTINCT FROM true) THEN

    SELECT COUNT(*) INTO photo_count
    FROM portfolio_photos
    WHERE provider_id = NEW.id;

    IF photo_count < 3 THEN
      RAISE EXCEPTION
        'Provider must have at least 3 portfolio photos to enable Risk-Free (currently has %).',
        photo_count
      USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
