-- BOND WORLD ONLINE — PostgreSQL Cloud Save Game Schema (Firebase SQL Connect)

CREATE TABLE public.game_saves (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id TEXT NOT NULL DEFAULT auth.uid(),
  slot_name TEXT NOT NULL DEFAULT 'slot_1',
  hero_name TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 1,
  zone_id TEXT NOT NULL DEFAULT 'starting_town',
  gold INTEGER NOT NULL DEFAULT 50,
  save_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT game_saves_user_slot_unique UNIQUE (user_id, slot_name),
  CONSTRAINT game_saves_level_check CHECK (level >= 1 AND level <= 100),
  CONSTRAINT game_saves_gold_check CHECK (gold >= 0)
);

CREATE INDEX game_saves_user_id_idx ON public.game_saves (user_id);

ALTER TABLE public.game_saves ENABLE ROW LEVEL SECURITY;

GRANT SELECT, DELETE ON public.game_saves TO authenticated;
GRANT INSERT (user_id, slot_name, hero_name, level, zone_id, gold, save_data, updated_at)
  ON public.game_saves TO authenticated;
GRANT UPDATE (hero_name, level, zone_id, gold, save_data, updated_at)
  ON public.game_saves TO authenticated;

CREATE POLICY game_saves_select ON public.game_saves
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY game_saves_insert ON public.game_saves
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY game_saves_update ON public.game_saves
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY game_saves_delete ON public.game_saves
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- Persistent Story Flags table for THE LOST CHRONICLES decisions
CREATE TABLE public.player_story_flags (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id TEXT NOT NULL DEFAULT auth.uid(),
  flag_key TEXT NOT NULL,
  flag_value TEXT NOT NULL DEFAULT 'true',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT player_story_flags_user_key_unique UNIQUE (user_id, flag_key)
);

CREATE INDEX player_story_flags_user_id_idx ON public.player_story_flags (user_id);

ALTER TABLE public.player_story_flags ENABLE ROW LEVEL SECURITY;

GRANT SELECT, DELETE ON public.player_story_flags TO authenticated;
GRANT INSERT (user_id, flag_key, flag_value, updated_at)
  ON public.player_story_flags TO authenticated;
GRANT UPDATE (flag_value, updated_at)
  ON public.player_story_flags TO authenticated;

CREATE POLICY player_story_flags_select ON public.player_story_flags
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY player_story_flags_insert ON public.player_story_flags
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY player_story_flags_update ON public.player_story_flags
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY player_story_flags_delete ON public.player_story_flags
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);
