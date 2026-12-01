-- Run once in a NEW Supabase project.
create table public.reports (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users on delete cascade,
 category text not null check(category in ('Stray','Lost','Found')), animal text not null constraint reports_animal_length_check check(char_length(animal) between 1 and 50),
 title text not null check(char_length(title) between 1 and 100), description text not null check(char_length(description) between 1 and 2000),
 location text not null check(char_length(location) between 1 and 150), contact_info text check(contact_info is null or char_length(contact_info) between 3 and 254), condition text not null default 'Unknown' constraint reports_condition_length_check check(char_length(condition) between 1 and 100),
 photo_path text, status text not null default 'Active' check(status in ('Active','In Progress','Resolved')),
 created_at timestamptz not null default now()
);
create table public.comments(id uuid primary key default gen_random_uuid(),report_id uuid not null references public.reports on delete cascade,owner_id uuid not null references auth.users on delete cascade,body text not null check(char_length(body) between 1 and 1000),created_at timestamptz not null default now());
create table public.notifications(id uuid primary key default gen_random_uuid(),recipient uuid not null references auth.users on delete cascade,report_id uuid not null references public.reports on delete cascade,message text not null,read boolean not null default false,created_at timestamptz not null default now());
create index on public.reports(owner_id); create index on public.comments(report_id); create index on public.comments(owner_id); create index on public.notifications(recipient); create index on public.notifications(report_id);
alter table public.reports enable row level security; alter table public.comments enable row level security; alter table public.notifications enable row level security;
revoke all on public.reports, public.comments, public.notifications from anon;
grant select on public.reports, public.comments to anon;
revoke truncate on public.reports, public.comments, public.notifications from authenticated;
grant select, insert, update, delete on public.reports to authenticated;
grant select, insert, delete on public.comments to authenticated;
revoke update on public.comments from authenticated; grant update(body) on public.comments to authenticated;
grant select on public.notifications to authenticated;
revoke update on public.notifications from authenticated; grant update(read) on public.notifications to authenticated;
create policy reports_read on public.reports for select to authenticated using(true);
create policy reports_read_anon on public.reports for select to anon using(true);
create policy reports_insert on public.reports for insert to authenticated with check((select auth.uid())=owner_id and (photo_path is null or split_part(photo_path,'/',1)=(select auth.uid())::text));
create policy reports_update on public.reports for update to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id and (photo_path is null or split_part(photo_path,'/',1)=(select auth.uid())::text));
create policy reports_delete on public.reports for delete to authenticated using((select auth.uid())=owner_id);
create function public.prevent_report_status_change_by_non_owner() returns trigger language plpgsql security definer set search_path='' as $$ begin if new.status is distinct from old.status and (select auth.uid()) is distinct from old.owner_id then raise exception 'Only the person who posted this report can change its status'; end if; return new; end; $$;
create trigger report_status_owner_guard before update of status on public.reports for each row execute function public.prevent_report_status_change_by_non_owner();
create policy comments_read on public.comments for select to authenticated using(true);
create policy comments_read_anon on public.comments for select to anon using(true);
create policy comments_insert on public.comments for insert to authenticated with check((select auth.uid())=owner_id);
create policy comments_update on public.comments for update to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
create policy comments_delete on public.comments for delete to authenticated using((select auth.uid())=owner_id);
create policy notifications_read on public.notifications for select to authenticated using((select auth.uid())=recipient);
create policy notifications_update on public.notifications for update to authenticated using((select auth.uid())=recipient) with check((select auth.uid())=recipient);
create function public.notify_comment() returns trigger language plpgsql security definer set search_path='' as $$ begin insert into public.notifications(recipient,report_id,message) select owner_id,id,'New comment on '||title from public.reports where id=new.report_id and owner_id<>new.owner_id; return new; end; $$;
create trigger comment_notification after insert on public.comments for each row execute function public.notify_comment();
revoke execute on function public.prevent_report_status_change_by_non_owner(), public.notify_comment() from public, anon, authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('report-photos','report-photos',false,5242880,array['image/jpeg','image/png','image/webp']);
create policy photo_read on storage.objects for select to authenticated using(bucket_id='report-photos');
create policy photo_read_anon on storage.objects for select to anon using(bucket_id='report-photos');
create policy photo_insert on storage.objects for insert to authenticated with check(bucket_id='report-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy photo_delete on storage.objects for delete to authenticated using(bucket_id='report-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
