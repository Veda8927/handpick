-- ============================================================
-- 00014_service_groups_and_tags.sql
--
-- Adds provider-owned menu groups and admin-curated global tags.
-- See docs/superpowers/specs/2026-04-11-service-categories-design.md
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1. TABLES
-- ------------------------------------------------------------

-- Per-provider menu groups (provider-owned).
CREATE TABLE service_groups (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  name        TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 40),
  sort_order  INT  NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Case-insensitive uniqueness so "Haircuts" and "haircuts" can't both exist.
CREATE UNIQUE INDEX service_groups_provider_lower_name_uniq
  ON service_groups (provider_id, lower(name));

CREATE INDEX service_groups_provider_sort_idx
  ON service_groups (provider_id, sort_order);

CREATE TRIGGER service_groups_updated_at
  BEFORE UPDATE ON service_groups
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- Admin-curated global taxonomy. Shared across providers within a vertical.
CREATE TABLE service_tags (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug       TEXT NOT NULL UNIQUE,
  label      TEXT NOT NULL,
  vertical   TEXT NOT NULL DEFAULT 'hair',
  synonyms   TEXT[] NOT NULL DEFAULT '{}',
  sort_order INT NOT NULL DEFAULT 0,
  active     BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX service_tags_vertical_active_idx
  ON service_tags (vertical, active, sort_order);


-- Join: which global tags are attached to which service.
CREATE TABLE service_tag_assignments (
  service_id UUID NOT NULL REFERENCES provider_services(id) ON DELETE CASCADE,
  tag_id     UUID NOT NULL REFERENCES service_tags(id) ON DELETE RESTRICT,
  PRIMARY KEY (service_id, tag_id)
);

CREATE INDEX service_tag_assignments_tag_idx
  ON service_tag_assignments (tag_id);


-- Add group_id to provider_services (nullable; filled by backfill below).
ALTER TABLE provider_services
  ADD COLUMN group_id UUID REFERENCES service_groups(id) ON DELETE SET NULL;

CREATE INDEX provider_services_group_idx ON provider_services (group_id);


-- ------------------------------------------------------------
-- 2. SEED — hair vertical tag list (~30 tags with synonyms)
-- ------------------------------------------------------------

INSERT INTO service_tags (slug, label, vertical, synonyms, sort_order) VALUES
  ('mens-haircut',      'Men''s haircut',      'hair', ARRAY['gents cut','men cut','boys cut','mens cut','mens haircut'],                                    1),
  ('womens-haircut',    'Women''s haircut',    'hair', ARRAY['ladies cut','women cut','womens cut','womens haircut'],                                        2),
  ('kids-haircut',      'Kids'' haircut',      'hair', ARRAY['childrens cut','toddler cut','kids cut','children cut','kids haircut'],                        3),
  ('fade',              'Fade',                'hair', ARRAY['taper fade','skin fade','bald fade','low fade','high fade','mid fade','taper'],                4),
  ('beard-trim',        'Beard trim',          'hair', ARRAY['beard shape','beard lineup','beard line up','beard sculpt','beard'],                           5),
  ('shave',             'Shave',               'hair', ARRAY['hot shave','straight razor','razor shave','straight razor shave'],                             6),
  ('full-color',        'Full color',          'hair', ARRAY['single process','all over color','all-over color','base color'],                               7),
  ('highlights',        'Highlights',          'hair', ARRAY['partial highlights','full highlights','foils','foil highlights'],                               8),
  ('balayage',          'Balayage',            'hair', ARRAY['painted highlights','hand painted','balyage','balayage highlights'],                            9),
  ('ombre',             'Ombre',               'hair', ARRAY['gradient color','dip dye','ombré','sombre'],                                                    10),
  ('root-touchup',      'Root touch-up',       'hair', ARRAY['roots','color retouch','root retouch','root touchup'],                                         11),
  ('toner',             'Toner',               'hair', ARRAY['glaze','gloss','hair gloss','hair toner'],                                                      12),
  ('color-correction',  'Color correction',    'hair', ARRAY['correction','fix color','colour correction'],                                                   13),
  ('blowout',           'Blowout',             'hair', ARRAY['blowdry','blow dry','blow dry style','wash and blow'],                                          14),
  ('updo',              'Updo',                'hair', ARRAY['special occasion','formal style','wedding hair','bridal hair','prom hair'],                     15),
  ('braids',            'Braids',              'hair', ARRAY['box braids','cornrows','french braid','knotless braids','feed in braids'],                      16),
  ('locs',              'Locs',                'hair', ARRAY['dreadlocks','dreads','locks','loc retwist','loc maintenance'],                                  17),
  ('extensions',        'Extensions',          'hair', ARRAY['hair extensions','weave','tape ins','tape in extensions','sew in','clip in'],                   18),
  ('keratin',           'Keratin treatment',   'hair', ARRAY['smoothing treatment','brazilian blowout','keratin smoothing','keratin'],                        19),
  ('perm',              'Perm',                'hair', ARRAY['permanent wave','perming'],                                                                     20),
  ('relaxer',           'Relaxer',             'hair', ARRAY['chemical straightening','hair relaxer','straightener'],                                         21),
  ('consultation',      'Consultation',        'hair', ARRAY['color consult','style consult','hair consultation','consult'],                                  22),
  ('wash-style',        'Wash & style',        'hair', ARRAY['shampoo and style','wash blow','wash and style','shampoo style'],                               23),
  ('deep-condition',    'Deep conditioning',   'hair', ARRAY['hair mask','conditioning treatment','deep conditioner','moisture treatment'],                   24),
  ('scalp-treatment',   'Scalp treatment',     'hair', ARRAY['scalp massage','scalp facial','scalp care'],                                                    25),
  ('curly-cut',         'Curly cut',           'hair', ARRAY['curly haircut','devacut','deva cut','dry cut','curly hair cut'],                                26),
  ('silk-press',        'Silk press',          'hair', ARRAY['silk pressed','press and curl','silkpress'],                                                    27),
  ('trim',              'Trim',                'hair', ARRAY['hair trim','ends trim','dusting'],                                                               28),
  ('bang-trim',         'Bang trim',           'hair', ARRAY['fringe trim','bangs','bang'],                                                                    29),
  ('kids-braids',       'Kids'' braids',       'hair', ARRAY['children braids','kid braids','kids box braids'],                                                30);


-- ------------------------------------------------------------
-- 3. BACKFILL — default group + auto-tag existing services
-- ------------------------------------------------------------
-- Every provider with existing services gets a single default
-- "Services" group. All their existing services move into it.
-- Providers can rename/split the group from the UI after launch.

INSERT INTO service_groups (provider_id, name, sort_order)
SELECT DISTINCT ps.provider_id, 'Services', 0
FROM provider_services ps
ON CONFLICT DO NOTHING;

UPDATE provider_services ps
SET group_id = sg.id
FROM service_groups sg
WHERE sg.provider_id = ps.provider_id
  AND sg.name = 'Services'
  AND ps.group_id IS NULL;


-- Auto-tag existing services by matching their display name (custom_name
-- or template name) against tag synonyms, case-insensitive. Up to 3 tags
-- per service are inserted. Services with no match get zero tags and
-- show up in an "untagged" admin queue (separate follow-up).

WITH svc_names AS (
  SELECT ps.id AS service_id,
         lower(coalesce(nullif(ps.custom_name, ''), st.name, '')) AS display_name
  FROM provider_services ps
  LEFT JOIN service_templates st ON st.id = ps.template_id
),
matches AS (
  SELECT DISTINCT ON (sn.service_id, t.id)
         sn.service_id,
         t.id AS tag_id
  FROM svc_names sn
  JOIN service_tags t ON t.active = true
  WHERE sn.display_name <> ''
    AND (
      sn.display_name LIKE '%' || lower(t.label) || '%'
      OR EXISTS (
        SELECT 1
        FROM unnest(t.synonyms) AS syn(word)
        WHERE sn.display_name LIKE '%' || lower(syn.word) || '%'
      )
    )
),
ranked AS (
  SELECT service_id, tag_id,
         row_number() OVER (PARTITION BY service_id ORDER BY tag_id) AS rn
  FROM matches
)
INSERT INTO service_tag_assignments (service_id, tag_id)
SELECT service_id, tag_id
FROM ranked
WHERE rn <= 3
ON CONFLICT DO NOTHING;


-- ------------------------------------------------------------
-- 4. RLS
-- ------------------------------------------------------------

ALTER TABLE service_groups          ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_tags            ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_tag_assignments ENABLE ROW LEVEL SECURITY;

-- service_groups: providers manage their own; public reads; admins see all.
CREATE POLICY "Public read service_groups"
  ON service_groups FOR SELECT
  USING (true);

CREATE POLICY "Providers manage own service_groups"
  ON service_groups FOR ALL
  USING (
    provider_id IN (SELECT id FROM providers WHERE user_id = auth.uid())
  );

CREATE POLICY "Admins manage service_groups"
  ON service_groups FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


-- service_tags: everyone reads active rows; only admins write.
CREATE POLICY "Public read service_tags"
  ON service_tags FOR SELECT
  USING (active = true OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Admins manage service_tags"
  ON service_tags FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


-- service_tag_assignments: providers manage their own service's tags;
-- public reads; admins see all.
CREATE POLICY "Public read service_tag_assignments"
  ON service_tag_assignments FOR SELECT
  USING (true);

CREATE POLICY "Providers manage own service tag assignments"
  ON service_tag_assignments FOR ALL
  USING (
    service_id IN (
      SELECT ps.id
      FROM provider_services ps
      JOIN providers p ON p.id = ps.provider_id
      WHERE p.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins manage service_tag_assignments"
  ON service_tag_assignments FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );


COMMIT;
