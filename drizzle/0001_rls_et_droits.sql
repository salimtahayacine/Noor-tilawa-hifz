-- Sécurité de la couche « API Data » de Supabase (PostgREST).
--
-- Toutes les tables du schéma `public` sont joignables avec la clé publique (anon / publishable)
-- via https://<projet>.supabase.co/rest/v1/… tant que RLS n'est pas activé.
-- Noor n'utilise PAS cette API pour les données : l'application lit et écrit via Drizzle
-- (DATABASE_URL, rôle `postgres` qui contourne RLS) et applique les droits dans le code serveur.
--
-- On active donc RLS SANS aucune policy = refus total pour les rôles anon et authenticated,
-- et on retire leurs privilèges (ceinture + bretelles).
ALTER TABLE "members" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "bookmarks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "reading_progress" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- Les rôles anon/authenticated n'existent que sur Supabase : on teste leur présence
-- pour que la même migration fonctionne sur un Postgres local classique.
DO $$
DECLARE
  role_name text;
BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format(
        'REVOKE ALL ON TABLE public.members, public.settings, public.sessions, public.bookmarks, public.reading_progress FROM %I',
        role_name
      );
      EXECUTE format(
        'REVOKE ALL ON SEQUENCE public.members_id_seq, public.sessions_id_seq, public.bookmarks_id_seq, public.reading_progress_id_seq FROM %I',
        role_name
      );
    END IF;
  END LOOP;
END
$$;
