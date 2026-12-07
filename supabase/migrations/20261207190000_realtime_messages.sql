-- Stream message changes to participants over Supabase Realtime, so a new
-- message or read receipt shows up without waiting for the polling interval.
-- Realtime applies the existing RLS ("Participants can read messages"), so a
-- client only ever receives rows from its own conversations.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;
