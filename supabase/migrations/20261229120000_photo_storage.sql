-- Phase 4b: a private bucket for report photos.
--
-- "Private" means nobody can read or write files through the public API. No
-- policies are added to storage.objects, so with row level security on (the
-- default) the browser keys are refused. Only trusted server code, using the
-- secret key, uploads files and creates short-lived signed links, and it only
-- links photos a moderator has approved.
--
-- Files are stored already re-encoded as WebP (see src/features/photos), so
-- the bucket accepts nothing else and caps each file at 2 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', false, 2097152, array['image/webp'])
on conflict (id) do nothing;
