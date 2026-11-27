-- Allow every BGSU sport in the per-sport access list (shared Supabase project).
-- Apply before each new sport's <folder>/supabase/schema.sql. Changes nothing else.
alter table private.sport_access drop constraint if exists sport_access_sport_check;
alter table private.sport_access add constraint sport_access_sport_check
  check (sport in ('hockey','volleyball','baseball','mens_basketball','mens_cross_country','football','mens_golf','mens_soccer','womens_basketball','womens_cross_country','womens_golf','gymnastics','womens_soccer','softball','swimming_diving','womens_tennis','womens_track_field'));
