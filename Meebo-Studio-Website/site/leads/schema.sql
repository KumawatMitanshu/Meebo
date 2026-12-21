-- Meebo Studio private CRM. Idempotent, additive migration for a new database.
begin;
create table if not exists public.allowed_users (
 email text primary key check (email = lower(trim(email)))
);
insert into public.allowed_users(email) values ('mitanshukumawat6@gmail.com'),('hello@meebostudio.com') on conflict do nothing;
alter table public.allowed_users enable row level security;
revoke all on public.allowed_users from anon, authenticated;
grant select on public.allowed_users to authenticated, supabase_auth_admin;
drop policy if exists allowed_self on public.allowed_users;
create policy allowed_self on public.allowed_users for select to authenticated using (email=lower(coalesce(auth.jwt()->>'email','')) and auth.uid() is not null);
drop policy if exists auth_hook_lookup on public.allowed_users;
create policy auth_hook_lookup on public.allowed_users for select to supabase_auth_admin using (true);
create or replace function public.is_allowed() returns boolean language sql stable security invoker set search_path = '' as $$
 select auth.uid() is not null and exists (select 1 from public.allowed_users a where a.email=lower(coalesce(auth.jwt()->>'email','')));
$$;
revoke all on function public.is_allowed() from public,anon;
grant execute on function public.is_allowed() to authenticated;
-- Enable this in Authentication > Hooks > Before User Created.
create or replace function public.meebo_before_user_created(event jsonb) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
 if exists(select 1 from public.allowed_users where email=lower(trim(coalesce(event->'user'->>'email','')))) then return '{}'::jsonb; end if;
 return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','This tool is private'));
end;
$$;
revoke all on function public.meebo_before_user_created(jsonb) from public,anon,authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.meebo_before_user_created(jsonb) to supabase_auth_admin;

create table if not exists public.leads (
 id uuid primary key default gen_random_uuid(), business_name text not null check(length(trim(business_name))>0),
 category text check(category in ('café','restaurant','pub','bakery','retail','hotel/stay','salon','other')),
 area text, city text, country text check(country in ('UK','India','UAE','Australia','Malaysia','USA','other')),
 address text, website_url text, website_status text check(website_status in ('none','weak','decent','Instagram only','delivery apps only')),
 instagram_url text, instagram_handle text, instagram_followers int check(instagram_followers>=0),
 google_maps_url text, google_rating numeric check(google_rating between 0 and 5), google_reviews_count int check(google_reviews_count>=0),
 email text, phone text, whatsapp text, decision_maker text, weakness text, signals text,
 source text check(source in ('Google Maps','Instagram','referral','walk-in','lead sheet','other')), source_detail text, checked boolean not null default false,
 stage text not null default 'New' check(stage in ('New','To check','Ready to message','Messaged','Follow-up due','Replied','Call booked','Preview sent','Proposal sent','Won','Live','Nurture','Lost')),
 priority text check(priority in ('hot','warm','cold')),
 channel text check(channel in ('Instagram DM','email','WhatsApp','LinkedIn','phone','in person')),
 first_touch date, last_touch date, touch_count int not null default 0 check(touch_count>=0), next_follow_up date,
 replied boolean not null default false, preview_sent boolean not null default false, preview_url text, video_sent boolean not null default false,
 call_date timestamptz, proposal_sent date, quote_amount numeric check(quote_amount>=0), currency text not null default 'GBP' check(currency in ('GBP','INR','AED','AUD','MYR','USD')),
 deposit_paid boolean not null default false, deposit_amount numeric check(deposit_amount>=0), final_paid boolean not null default false,
 lost_reason text, do_not_contact boolean not null default false,
 owner text default lower(auth.jwt()->>'email') check(owner in ('mitanshukumawat6@gmail.com','hello@meebostudio.com')),
 tags text[] not null default '{}', notes text, opened text, legal_form text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create table if not exists public.activities (
 id uuid primary key default gen_random_uuid(), lead_id uuid not null references public.leads(id) on delete cascade,
 type text not null check(type in ('message_sent','follow_up_sent','reply_received','call','note','preview_sent','proposal_sent','payment','stage_change')),
 channel text, summary text, body text, occurred_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create table if not exists public.tasks (
 id uuid primary key default gen_random_uuid(), lead_id uuid references public.leads(id) on delete cascade,
 title text not null check(length(trim(title))>0), due_date date, done boolean not null default false, done_at timestamptz, created_by uuid default auth.uid()
);
create table if not exists public.templates (
 id uuid primary key default gen_random_uuid(), name text not null, channel text not null, step text not null check(step in ('message_1','follow_up_day3','follow_up_day7','follow_up_day14','objection','other')),
 body text not null, unique(name,channel,step)
);
create table if not exists public.settings (
 id int primary key default 1 check(id=1), default_currency text not null default 'GBP' check(default_currency in ('GBP','INR','AED','AUD','MYR','USD')),
 default_quote numeric not null default 499 check(default_quote>=0), deposit_split numeric[] not null default array[249,250]::numeric[] check(cardinality(deposit_split)=2 and deposit_split[1]>=0 and deposit_split[2]>=0),
 follow_up_days int[] not null default array[3,7,14] check(cardinality(follow_up_days)=3 and follow_up_days[1]>0 and follow_up_days[2]>0 and follow_up_days[3]>0),
 max_touches int not null default 4 check(max_touches between 1 and 4), daily_target int not null default 15 check(daily_target>0),
 currencies text[] not null default array['GBP','INR','AED','AUD','MYR','USD'], my_name text not null default 'Mitanshu'
);
insert into public.settings(id) values (1) on conflict do nothing;
create index if not exists leads_stage_idx on public.leads(stage);
create index if not exists leads_next_follow_up_idx on public.leads(next_follow_up) where do_not_contact=false;
create index if not exists leads_owner_idx on public.leads(owner);
create index if not exists leads_business_idx on public.leads(lower(business_name));
create index if not exists leads_duplicate_name_city_idx on public.leads(lower(business_name),lower(city));
create index if not exists leads_instagram_idx on public.leads(lower(instagram_handle)) where instagram_handle is not null;
create index if not exists leads_website_idx on public.leads(lower(website_url)) where website_url is not null;
create index if not exists activities_lead_date_idx on public.activities(lead_id,occurred_at desc);
create index if not exists activities_date_idx on public.activities(occurred_at desc);
create index if not exists tasks_lead_idx on public.tasks(lead_id);
create index if not exists tasks_due_idx on public.tasks(due_date) where not done;

-- All workspace data is shared between exactly the two authorised accounts.
-- The allowlist itself is read-only to users; no user can add a third account.
do $$ declare t text; begin
 foreach t in array array['leads','activities','tasks','templates','settings'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon,authenticated',t);
  execute format('grant select,insert,update,delete on public.%I to authenticated',t);
  execute format('drop policy if exists meebo_private on public.%I',t);
  execute format('create policy meebo_private on public.%I for all to authenticated using ((select public.is_allowed())) with check ((select public.is_allowed()))',t);
 end loop;
end $$;
-- Client may update settings, but may not delete the singleton row.
revoke insert,delete on public.settings from authenticated;

create or replace function public.meebo_lead_before_write() returns trigger language plpgsql security invoker set search_path='' as $$
declare conf public.settings%rowtype; changed boolean;
begin
 new.updated_at=now();
 select * into conf from public.settings where id=1;
 if tg_op='INSERT' then changed=true; else changed=(new.touch_count is distinct from old.touch_count or new.last_touch is distinct from old.last_touch or new.first_touch is distinct from old.first_touch or new.replied is distinct from old.replied or new.do_not_contact is distinct from old.do_not_contact); end if;
 if new.final_paid then new.deposit_paid=true; new.stage='Live'; end if;
 if new.deposit_paid and new.stage not in ('Live','Lost') then new.stage='Won'; end if;
 if new.do_not_contact or new.replied or new.stage in ('Lost','Nurture','Won','Live','Call booked','Preview sent','Proposal sent','Replied') then
  new.next_follow_up=null;
 elsif new.touch_count>=coalesce(conf.max_touches,4) then
  new.stage='Nurture'; new.next_follow_up=null;
 elsif changed and new.last_touch is not null and new.touch_count>0 then
  new.next_follow_up=new.last_touch + (coalesce(conf.follow_up_days,array[3,7,14]))[least(new.touch_count,3)];
 elsif new.first_touch is null then new.next_follow_up=null;
 end if;
 return new;
end;
$$;
drop trigger if exists meebo_lead_before_write on public.leads;
create trigger meebo_lead_before_write before insert or update on public.leads for each row execute function public.meebo_lead_before_write();
create or replace function public.meebo_stage_activity() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.stage is distinct from old.stage then
  insert into public.activities(lead_id,type,summary) values(new.id,'stage_change',old.stage||' → '||new.stage);
 end if; return new;
end;
$$;
drop trigger if exists meebo_stage_activity on public.leads;
create trigger meebo_stage_activity after update on public.leads for each row execute function public.meebo_stage_activity();
create or replace function public.meebo_task_done() returns trigger language plpgsql security invoker set search_path='' as $$
begin if new.done then new.done_at=coalesce(new.done_at,now()); else new.done_at=null; end if; return new; end;
$$;
drop trigger if exists meebo_task_done on public.tasks;
create trigger meebo_task_done before insert or update on public.tasks for each row execute function public.meebo_task_done();

-- A touch is one atomic transaction; concurrent users cannot lose increments.
create or replace function public.meebo_log_touch(p_id uuid,p_channel text,p_body text,p_today date)
returns public.leads language plpgsql security invoker set search_path='' as $$
declare l public.leads; conf public.settings%rowtype;
begin
 if not public.is_allowed() then raise exception 'This tool is private'; end if;
 select * into l from public.leads where id=p_id for update;
 if not found then raise exception 'Lead not found'; end if;
 select * into conf from public.settings where id=1;
 if l.do_not_contact or l.replied or l.stage in ('Lost','Won','Live','Nurture','Replied','Call booked','Preview sent','Proposal sent') or l.touch_count>=conf.max_touches then raise exception 'Lead is not eligible for automatic outreach'; end if;
 if not l.checked then raise exception 'Check website and Instagram first'; end if;
 if trim(coalesce(p_body,''))='' then raise exception 'Message is required'; end if;
 insert into public.activities(lead_id,type,channel,summary,body) values(l.id,case when l.touch_count=0 then 'message_sent' else 'follow_up_sent' end,p_channel,'Touch '||(l.touch_count+1),p_body);
 update public.leads set channel=p_channel,first_touch=coalesce(first_touch,p_today),last_touch=p_today,touch_count=touch_count+1,stage=case when touch_count+1>=conf.max_touches then 'Nurture' else 'Messaged' end where id=p_id returning * into l;
 return l;
end;
$$;
revoke all on function public.meebo_log_touch(uuid,text,text,date) from public,anon;
grant execute on function public.meebo_log_touch(uuid,text,text,date) to authenticated;
create or replace function public.meebo_mark_replied(p_id uuid,p_body text default null)
returns public.leads language plpgsql security invoker set search_path='' as $$
declare l public.leads;
begin
 if not public.is_allowed() then raise exception 'This tool is private'; end if;
 update public.leads set replied=true,stage=case when stage in ('Won','Live','Lost') then stage else 'Replied' end,next_follow_up=null where id=p_id returning * into l;
 if not found then raise exception 'Lead not found'; end if;
 insert into public.activities(lead_id,type,channel,summary,body) values(p_id,'reply_received',l.channel,'Reply received',p_body);
 return l;
end;
$$;
revoke all on function public.meebo_mark_replied(uuid,text) from public,anon;
grant execute on function public.meebo_mark_replied(uuid,text) to authenticated;

-- Do not overwrite templates already edited by the owner.
insert into public.templates(name,channel,step,body) values
('First introduction','Instagram DM','message_1','Hi {{first_name}}, I came across {{business_name}} in {{area}} and noticed {{weakness}}. I run Meebo Studio and had a few ideas for your online presence. Would you be open to taking a look?'),
('Day 3 check-in','Instagram DM','follow_up_day3','Hi {{first_name}}, thought I would leave this here in case the timing is better now. Happy to share a quick idea for {{business_name}} if useful.'),
('Day 7 check-in','Instagram DM','follow_up_day7','Hi {{first_name}}, I still think there is a lovely opportunity for {{business_name}}. Would a quick preview help you decide if it is worth exploring?'),
('Day 14 close the loop','Instagram DM','follow_up_day14','Hi {{first_name}}, I will leave this with you for now. If you ever want to revisit the online presence for {{business_name}}, happy to chat.'),
('Email introduction','email','message_1','Hi {{first_name}}, I came across {{business_name}} and noticed {{weakness}}. We designed a preview of how your online presence could look: {{preview_url}}. Would you be open to a quick conversation? — {{my_name}}, Meebo Studio'),
('WhatsApp introduction','WhatsApp','message_1','Hi {{first_name}}, I am {{my_name}} from Meebo Studio. I came across {{business_name}} and had an idea about {{weakness}}. Would you be open to seeing a quick preview?'),
('Too expensive','All','objection','Completely understand. We can discuss a smaller scope that covers the essentials, or revisit when the timing makes sense.'),
('Already have a website','All','objection','That makes sense. I had a few ideas for improving what is already there, rather than starting again. Happy to share them if helpful.'),
('Not now','All','objection','Of course. I will leave it with you for now. Happy to reconnect whenever the timing is right.'),
('Send details','All','objection','Absolutely. I will send a short overview of the proposed scope, preview and timeline. We can put the site live on your own domain.'),
('Who are you','All','objection','I am {{my_name}}, from Meebo Studio. We design websites, visual identities and menus for independent hospitality brands. Our work is at meebostudio.com.'),
('Only Instagram','All','objection','Instagram is a great starting point. A simple site can make menus, opening hours and enquiries easier to find, while still sending people to your Instagram.')
on conflict(name,channel,step) do nothing;
-- Add to realtime publication only if not already present.
do $$ declare t text; begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') then
  foreach t in array array['leads','activities','tasks','templates','settings'] loop
   if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then execute format('alter publication supabase_realtime add table public.%I',t); end if;
  end loop;
 end if;
end $$;
commit;
begin;
-- Keep the platform's automatic RLS event trigger intact, but prevent direct API execution.
do $$ begin
 if to_regprocedure('public.rls_auto_enable()') is not null then
  revoke execute on function public.rls_auto_enable() from public,anon,authenticated;
 end if;
end $$;
-- Record Won/Live only when payment fields support those stages.
do $$ begin
 if not exists(select 1 from pg_constraint where conname='meebo_won_payment' and conrelid='public.leads'::regclass) then
  alter table public.leads add constraint meebo_won_payment check(stage<>'Won' or deposit_paid);
 end if;
 if not exists(select 1 from pg_constraint where conname='meebo_live_payment' and conrelid='public.leads'::regclass) then
  alter table public.leads add constraint meebo_live_payment check(stage<>'Live' or (deposit_paid and final_paid));
 end if;
end $$;
create or replace function public.meebo_refresh_schedules() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.follow_up_days is distinct from old.follow_up_days or new.max_touches is distinct from old.max_touches then
  update public.leads set stage=case when touch_count>=new.max_touches then 'Nurture' else stage end,
   next_follow_up=case when touch_count>=new.max_touches then null else last_touch+(new.follow_up_days)[least(touch_count,3)] end
  where not do_not_contact and not replied and touch_count>0 and last_touch is not null and stage not in ('Won','Live','Lost','Nurture','Replied','Call booked','Preview sent','Proposal sent');
 end if; return new;
end $$;
drop trigger if exists meebo_refresh_schedules on public.settings;
create trigger meebo_refresh_schedules after update on public.settings for each row execute function public.meebo_refresh_schedules();
commit;

-- Structured service recommendations (additive; no access-policy changes).
begin;
alter table public.leads add column if not exists service_priorities jsonb not null default '[]'::jsonb;
do $$ begin
 if not exists(select 1 from pg_constraint where conname='meebo_service_priorities_array' and conrelid='public.leads'::regclass) then
  alter table public.leads add constraint meebo_service_priorities_array check (case when jsonb_typeof(service_priorities)='array' then jsonb_array_length(service_priorities)<=20 else false end);
 end if;
end $$;
comment on column public.leads.service_priorities is 'Ordered list of service opportunities; each item has service, priority (High/Medium/Low), reason. Recommendations, not confirmed purchasing intent.';
commit;

-- Public founder contacts (additive; existing access policies unchanged).
begin;
alter table public.leads add column if not exists founder_whatsapp text, add column if not exists founder_instagram_url text, add column if not exists founder_email text, add column if not exists founder_linkedin_url text, add column if not exists founder_contact_notes text;
comment on column public.leads.founder_contact_notes is 'Public professional contact evidence, channel attribution, and other founder profiles; no inferred private contacts.';
commit;
