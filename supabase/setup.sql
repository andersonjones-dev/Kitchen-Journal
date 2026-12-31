-- Pinch of Home: database setup. Safe to run again. Already applied to the "Let's Go" Supabase project.
-- All tables start with kj_ so they never mix with other apps in the same project.

create table if not exists public.kj_cookbooks(id uuid primary key default gen_random_uuid(),name text not null,shared boolean not null default false,contrib_own_only boolean not null default true,created_by uuid references auth.users(id) on delete set null,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table if not exists public.kj_members(cookbook_id uuid not null references public.kj_cookbooks(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,role text not null check (role in ('owner','editor','contributor','viewer')),display_name text not null default 'Someone',created_at timestamptz not null default now(),primary key(cookbook_id,user_id));
create table if not exists public.kj_invites(id uuid primary key default gen_random_uuid(),cookbook_id uuid not null references public.kj_cookbooks(id) on delete cascade,role text not null check (role in ('editor','contributor','viewer')),secret text not null,created_by uuid references auth.users(id) on delete set null,created_at timestamptz not null default now(),expires_at timestamptz not null default now()+interval '14 days');
-- A recipe belongs to its owner, not to a cookbook. Cookbooks only link to it, so a recipe can sit in several cookbooks without copies.
create table if not exists public.kj_recipes(id uuid primary key default gen_random_uuid(),owner_id uuid references auth.users(id) on delete set null,by_user uuid references auth.users(id) on delete set null,by_name text not null default '',entered_by uuid references auth.users(id) on delete set null,entered_name text not null default '',name text not null,group_id uuid,is_private boolean not null default false,is_draft boolean not null default false,body jsonb not null default '{}'::jsonb,version integer not null default 1,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table if not exists public.kj_recipe_cookbooks(recipe_id uuid not null references public.kj_recipes(id) on delete cascade,cookbook_id uuid not null references public.kj_cookbooks(id) on delete cascade,added_by uuid references auth.users(id) on delete set null,added_at timestamptz not null default now(),primary key(recipe_id,cookbook_id));
create table if not exists public.kj_favourites(user_id uuid not null references auth.users(id) on delete cascade,recipe_id uuid not null references public.kj_recipes(id) on delete cascade,primary key(user_id,recipe_id));
create table if not exists public.kj_cooked(id uuid primary key default gen_random_uuid(),recipe_id uuid not null references public.kj_recipes(id) on delete cascade,user_id uuid references auth.users(id) on delete set null,cooked_on date not null default current_date,created_at timestamptz not null default now());
create table if not exists public.kj_plan(id uuid primary key default gen_random_uuid(),cookbook_id uuid not null references public.kj_cookbooks(id) on delete cascade,plan_date date not null,meal text not null check (meal in ('Breakfast','Lunch','Dinner','Snacks')),recipe_id uuid not null references public.kj_recipes(id) on delete cascade,created_by uuid references auth.users(id) on delete set null,created_at timestamptz not null default now());
create table if not exists public.kj_stock(id uuid primary key default gen_random_uuid(),cookbook_id uuid not null references public.kj_cookbooks(id) on delete cascade,name text not null,qty text not null default '',unit text not null default '',status text not null default 'Available' check (status in ('Available','Low','Out of stock')),note text not null default '',updated_at timestamptz not null default now());
create table if not exists public.kj_shop(id uuid primary key default gen_random_uuid(),cookbook_id uuid not null references public.kj_cookbooks(id) on delete cascade,name text not null,done boolean not null default false,created_at timestamptz not null default now());
create index if not exists kj_members_user on public.kj_members(user_id);
create index if not exists kj_rc_cb on public.kj_recipe_cookbooks(cookbook_id);
create index if not exists kj_plan_cb on public.kj_plan(cookbook_id,plan_date);
create index if not exists kj_stock_cb on public.kj_stock(cookbook_id);
create index if not exists kj_shop_cb on public.kj_shop(cookbook_id);
create index if not exists kj_cooked_r on public.kj_cooked(recipe_id);
alter table public.kj_cookbooks enable row level security;alter table public.kj_members enable row level security;alter table public.kj_invites enable row level security;alter table public.kj_recipes enable row level security;alter table public.kj_recipe_cookbooks enable row level security;alter table public.kj_favourites enable row level security;alter table public.kj_cooked enable row level security;alter table public.kj_plan enable row level security;alter table public.kj_stock enable row level security;alter table public.kj_shop enable row level security;

-- Helpers
create or replace function public.kj_role(p_cb uuid) returns text language sql stable security definer set search_path=public as $$ select role from public.kj_members where cookbook_id=p_cb and user_id=auth.uid() $$;
create or replace function public.kj_can_see_recipe(p_r uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.kj_recipes r where r.id=p_r and (r.owner_id=auth.uid() or (not r.is_private and exists(select 1 from public.kj_recipe_cookbooks rc join public.kj_members m on m.cookbook_id=rc.cookbook_id and m.user_id=auth.uid() where rc.recipe_id=r.id)))) $$;
create or replace function public.kj_can_edit_recipe(p_r uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.kj_recipes r where r.id=p_r and (r.owner_id=auth.uid() or r.by_user=auth.uid() or r.entered_by=auth.uid() or (not r.is_private and exists(select 1 from public.kj_recipe_cookbooks rc join public.kj_members m on m.cookbook_id=rc.cookbook_id and m.user_id=auth.uid() join public.kj_cookbooks c on c.id=rc.cookbook_id where rc.recipe_id=r.id and (m.role in ('owner','editor') or (m.role='contributor' and not c.contrib_own_only)))))) $$;
create or replace function public.kj_bump() returns trigger language plpgsql set search_path=public as $$ begin new.version:=old.version+1; new.updated_at:=now(); return new; end $$;
drop trigger if exists kj_recipes_bump on public.kj_recipes;
create trigger kj_recipes_bump before update on public.kj_recipes for each row execute function public.kj_bump();
create or replace function public.kj_real() returns void language plpgsql stable set search_path=public as $$ begin if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'Sign in with your email first'; end if; end $$;
create or replace function public.kj_create_cookbook(p_name text,p_shared boolean,p_display text) returns uuid language plpgsql security definer set search_path=public as $$ declare v uuid; begin perform public.kj_real(); insert into public.kj_cookbooks(name,shared,created_by) values(left(trim(p_name),80),p_shared,auth.uid()) returning id into v; insert into public.kj_members(cookbook_id,user_id,role,display_name) values(v,auth.uid(),'owner',coalesce(nullif(trim(p_display),''),'Someone')); return v; end $$;
create or replace function public.kj_set_name(p_name text) returns void language plpgsql security definer set search_path=public as $$ begin perform public.kj_real(); update public.kj_members set display_name=left(trim(p_name),60) where user_id=auth.uid(); end $$;
create or replace function public.kj_create_invite(p_cb uuid,p_role text) returns text language plpgsql security definer set search_path=public as $$ declare v uuid; s text; begin perform public.kj_real(); if public.kj_role(p_cb)<>'owner' then raise exception 'Only the owner can invite'; end if; if p_role not in ('editor','contributor','viewer') then raise exception 'Bad role'; end if; s:=replace(gen_random_uuid()::text,'-',''); insert into public.kj_invites(cookbook_id,role,secret,created_by) values(p_cb,p_role,s,auth.uid()) returning id into v; return v::text||'.'||s; end $$;
create or replace function public.kj_accept_invite(p_code text,p_display text) returns uuid language plpgsql security definer set search_path=public as $$ declare i public.kj_invites; begin perform public.kj_real(); select * into i from public.kj_invites where id::text=split_part(p_code,'.',1) and secret=split_part(p_code,'.',2) and expires_at>now(); if not found then raise exception 'This invite is not valid or has expired'; end if; insert into public.kj_members(cookbook_id,user_id,role,display_name) values(i.cookbook_id,auth.uid(),i.role,coalesce(nullif(trim(p_display),''),'Someone')) on conflict do nothing; return i.cookbook_id; end $$;
create or replace function public.kj_path_cb(p_name text) returns uuid language plpgsql immutable set search_path=public as $$ begin return split_part(p_name,'/',1)::uuid; exception when others then return null; end $$;

-- Access rules
drop policy if exists kj_cb_sel on public.kj_cookbooks; create policy kj_cb_sel on public.kj_cookbooks for select to authenticated using (public.kj_role(id) is not null);
drop policy if exists kj_cb_upd on public.kj_cookbooks; create policy kj_cb_upd on public.kj_cookbooks for update to authenticated using (public.kj_role(id)='owner') with check (public.kj_role(id)='owner');
drop policy if exists kj_cb_del on public.kj_cookbooks; create policy kj_cb_del on public.kj_cookbooks for delete to authenticated using (public.kj_role(id)='owner');
drop policy if exists kj_m_sel on public.kj_members; create policy kj_m_sel on public.kj_members for select to authenticated using (public.kj_role(cookbook_id) is not null);
drop policy if exists kj_m_upd on public.kj_members; create policy kj_m_upd on public.kj_members for update to authenticated using (public.kj_role(cookbook_id)='owner' and user_id<>auth.uid()) with check (public.kj_role(cookbook_id)='owner' and role<>'owner');
drop policy if exists kj_m_del on public.kj_members; create policy kj_m_del on public.kj_members for delete to authenticated using ((public.kj_role(cookbook_id)='owner' and user_id<>auth.uid()) or (user_id=auth.uid() and role<>'owner'));
drop policy if exists kj_inv_sel on public.kj_invites; create policy kj_inv_sel on public.kj_invites for select to authenticated using (public.kj_role(cookbook_id)='owner');
drop policy if exists kj_inv_del on public.kj_invites; create policy kj_inv_del on public.kj_invites for delete to authenticated using (public.kj_role(cookbook_id)='owner');
drop policy if exists kj_r_sel on public.kj_recipes; create policy kj_r_sel on public.kj_recipes for select to authenticated using (public.kj_can_see_recipe(id));
drop policy if exists kj_r_ins on public.kj_recipes; create policy kj_r_ins on public.kj_recipes for insert to authenticated with check (owner_id=auth.uid() and entered_by=auth.uid());
drop policy if exists kj_r_upd on public.kj_recipes; create policy kj_r_upd on public.kj_recipes for update to authenticated using (public.kj_can_edit_recipe(id)) with check (public.kj_can_edit_recipe(id));
drop policy if exists kj_r_del on public.kj_recipes; create policy kj_r_del on public.kj_recipes for delete to authenticated using (public.kj_can_edit_recipe(id));
drop policy if exists kj_rc_sel on public.kj_recipe_cookbooks; create policy kj_rc_sel on public.kj_recipe_cookbooks for select to authenticated using (public.kj_role(cookbook_id) is not null and public.kj_can_see_recipe(recipe_id));
drop policy if exists kj_rc_ins on public.kj_recipe_cookbooks; create policy kj_rc_ins on public.kj_recipe_cookbooks for insert to authenticated with check (public.kj_role(cookbook_id) in ('owner','editor','contributor') and public.kj_can_edit_recipe(recipe_id));
drop policy if exists kj_rc_del on public.kj_recipe_cookbooks; create policy kj_rc_del on public.kj_recipe_cookbooks for delete to authenticated using (public.kj_role(cookbook_id) in ('owner','editor','contributor') and public.kj_can_edit_recipe(recipe_id));
drop policy if exists kj_f_all on public.kj_favourites; create policy kj_f_all on public.kj_favourites for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid() and public.kj_can_see_recipe(recipe_id));
drop policy if exists kj_c_sel on public.kj_cooked; create policy kj_c_sel on public.kj_cooked for select to authenticated using (public.kj_can_see_recipe(recipe_id));
drop policy if exists kj_c_ins on public.kj_cooked; create policy kj_c_ins on public.kj_cooked for insert to authenticated with check (user_id=auth.uid() and public.kj_can_see_recipe(recipe_id));
drop policy if exists kj_p_sel on public.kj_plan; create policy kj_p_sel on public.kj_plan for select to authenticated using (public.kj_role(cookbook_id) is not null);
drop policy if exists kj_p_w on public.kj_plan; create policy kj_p_w on public.kj_plan for all to authenticated using (public.kj_role(cookbook_id) in ('owner','editor','contributor')) with check (public.kj_role(cookbook_id) in ('owner','editor','contributor') and public.kj_can_see_recipe(recipe_id));
drop policy if exists kj_s_sel on public.kj_stock; create policy kj_s_sel on public.kj_stock for select to authenticated using (public.kj_role(cookbook_id) is not null);
drop policy if exists kj_s_w on public.kj_stock; create policy kj_s_w on public.kj_stock for all to authenticated using (public.kj_role(cookbook_id) in ('owner','editor','contributor')) with check (public.kj_role(cookbook_id) in ('owner','editor','contributor'));
drop policy if exists kj_sh_sel on public.kj_shop; create policy kj_sh_sel on public.kj_shop for select to authenticated using (public.kj_role(cookbook_id) is not null);
drop policy if exists kj_sh_w on public.kj_shop; create policy kj_sh_w on public.kj_shop for all to authenticated using (public.kj_role(cookbook_id) in ('owner','editor','contributor')) with check (public.kj_role(cookbook_id) in ('owner','editor','contributor'));

-- Grants (explicit, so nothing fails with 403 "permission denied")
revoke all on public.kj_cookbooks,public.kj_members,public.kj_invites,public.kj_recipes,public.kj_recipe_cookbooks,public.kj_favourites,public.kj_cooked,public.kj_plan,public.kj_stock,public.kj_shop from anon,public;
grant select,update,delete on public.kj_cookbooks to authenticated;
grant select,update,delete on public.kj_members to authenticated;
grant select,delete on public.kj_invites to authenticated;
grant select,insert,update,delete on public.kj_recipes,public.kj_recipe_cookbooks,public.kj_favourites,public.kj_plan,public.kj_stock,public.kj_shop to authenticated;
grant select,insert on public.kj_cooked to authenticated;
revoke all on function public.kj_role(uuid),public.kj_can_see_recipe(uuid),public.kj_can_edit_recipe(uuid),public.kj_real(),public.kj_create_cookbook(text,boolean,text),public.kj_set_name(text),public.kj_create_invite(uuid,text),public.kj_accept_invite(text,text),public.kj_path_cb(text) from public,anon;
grant execute on function public.kj_role(uuid),public.kj_can_see_recipe(uuid),public.kj_can_edit_recipe(uuid),public.kj_real(),public.kj_create_cookbook(text,boolean,text),public.kj_set_name(text),public.kj_create_invite(uuid,text),public.kj_accept_invite(text,text),public.kj_path_cb(text) to authenticated;

-- Private photo and audio storage. Folder name is the cookbook id.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('kj-media','kj-media',false,6291456,array['image/jpeg','image/png','image/webp','audio/mpeg','audio/mp4','audio/webm','audio/wav']) on conflict(id) do nothing;
drop policy if exists kj_media_sel on storage.objects; create policy kj_media_sel on storage.objects for select to authenticated using (bucket_id='kj-media' and public.kj_role(public.kj_path_cb(name)) is not null);
drop policy if exists kj_media_ins on storage.objects; create policy kj_media_ins on storage.objects for insert to authenticated with check (bucket_id='kj-media' and public.kj_role(public.kj_path_cb(name)) in ('owner','editor','contributor'));
drop policy if exists kj_media_del on storage.objects; create policy kj_media_del on storage.objects for delete to authenticated using (bucket_id='kj-media' and public.kj_role(public.kj_path_cb(name)) in ('owner','editor'));

-- Menus, household measures, nicknames, cooked-it notes (already applied as migration kj_menus_terms_notes)
alter table public.kj_cooked add column if not exists note text;
create table if not exists public.kj_menus(id uuid primary key,cookbook_id uuid not null references public.kj_cookbooks(id) on delete cascade,name text not null,event_date date,guests int not null default 12 check(guests between 1 and 1000),created_by uuid default auth.uid(),created_at timestamptz default now());
create table if not exists public.kj_menu_items(menu_id uuid not null references public.kj_menus(id) on delete cascade,recipe_id uuid not null references public.kj_recipes(id) on delete cascade,position int default 0,primary key(menu_id,recipe_id));
create table if not exists public.kj_terms(id uuid primary key,cookbook_id uuid not null references public.kj_cookbooks(id) on delete cascade,kind text not null check(kind in ('measure','nick')),name text not null,value text not null,created_by uuid default auth.uid(),created_at timestamptz default now());
-- Row-level security, policies and grants for these three tables: see migration kj_menus_terms_notes in the Supabase project (members read; owner/editor/contributor write).

-- Saving recipes goes through this function so owner and permissions are set on the server (no row-level-security surprises).
drop function if exists public.kj_save_recipe(uuid,jsonb,uuid[],int);
create or replace function public.kj_save_recipe(p_id uuid, p_row jsonb, p_cbs uuid[] default null, p_version int default null)
returns int language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); cb uuid; v int;
begin
  if uid is null then raise exception 'Not signed in' using errcode='42501'; end if;
  if p_version is null then
    foreach cb in array coalesce(p_cbs,'{}') loop
      if coalesce(public.kj_role(cb),'') not in ('owner','editor','contributor') then
        raise exception 'You cannot add recipes to this cookbook' using errcode='42501'; end if;
    end loop;
    insert into public.kj_recipes(id,owner_id,by_user,entered_by,name,group_id,is_private,is_draft,by_name,entered_name,body)
    values(p_id,uid,uid,uid,p_row->>'name',nullif(p_row->>'group_id','')::uuid,coalesce((p_row->>'is_private')::boolean,false),coalesce((p_row->>'is_draft')::boolean,false),coalesce(p_row->>'by_name',''),coalesce(p_row->>'entered_name',''),coalesce(p_row->'body','{}'::jsonb))
    on conflict (id) do nothing;
    foreach cb in array coalesce(p_cbs,'{}') loop
      insert into public.kj_recipe_cookbooks(recipe_id,cookbook_id,added_by) values(p_id,cb,uid) on conflict do nothing;
    end loop;
    select version into v from public.kj_recipes where id=p_id and owner_id=uid;
    return v;
  else
    update public.kj_recipes set name=p_row->>'name',group_id=nullif(p_row->>'group_id','')::uuid,is_private=coalesce((p_row->>'is_private')::boolean,false),is_draft=coalesce((p_row->>'is_draft')::boolean,false),by_name=coalesce(p_row->>'by_name',by_name),entered_name=coalesce(p_row->>'entered_name',entered_name),body=coalesce(p_row->'body','{}'::jsonb)
    where id=p_id and version=p_version and public.kj_can_edit_recipe(p_id) returning version into v;
    return v;
  end if;
end $$;
revoke all on function public.kj_save_recipe(uuid,jsonb,uuid[],int) from public, anon;
grant execute on function public.kj_save_recipe(uuid,jsonb,uuid[],int) to authenticated;
