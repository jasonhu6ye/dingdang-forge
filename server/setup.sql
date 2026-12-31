-- 叮当大乱锻：账号和云端存档。整段粘贴到 Supabase 的 SQL Editor 里运行一次，重复运行不会丢数据。
-- 表放在不对外开放的 forge 里，网页只能调用下面的 dd_ 函数。密码只存加盐哈希，看不到原文。
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists forge;
revoke all on schema forge from public;

create table if not exists forge.users (
  id bigint generated always as identity primary key,
  key text not null unique,              -- 小写名字，防止只差大小写的重名
  name text not null,
  pass text not null,
  data jsonb not null default '{}',
  rev int not null default 0,
  fails int not null default 0,
  locked timestamptz,
  made timestamptz not null default now(),
  seen timestamptz not null default now()
);
create table if not exists forge.tokens (
  hash bytea primary key,
  uid bigint not null references forge.users(id) on delete cascade,
  ends timestamptz not null
);
create index if not exists tokens_uid on forge.tokens(uid);
create index if not exists users_made on forge.users(made);
alter table forge.users enable row level security;
alter table forge.tokens enable row level security;

create or replace function forge.issue(p_uid bigint) returns text language plpgsql set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  delete from forge.tokens where ends < now();
  -- 每个账号最多同时登录10台设备
  delete from forge.tokens where hash in (select hash from forge.tokens where uid = p_uid order by ends desc offset 9);
  insert into forge.tokens values (extensions.digest(t, 'sha256'), p_uid, now() + interval '180 days');
  return t;
end $$;

create or replace function forge.who(p_token text) returns bigint language sql stable set search_path = '' as $$
  select uid from forge.tokens where hash = extensions.digest(coalesce(p_token, ''), 'sha256') and ends > now()
$$;

-- 核对密码；连错8次锁5分钟。返回 ok / wrong / locked
create or replace function forge.check_pass(p_name text, p_pass text) returns text language plpgsql set search_path = '' as $$
declare u forge.users;
begin
  select * into u from forge.users where key = lower(p_name) for update;
  if not found then perform extensions.crypt(left(coalesce(p_pass, ''), 72), extensions.gen_salt('bf', 10)); return 'wrong'; end if;
  if u.locked > now() then return 'locked'; end if;
  if octet_length(p_pass) <= 72 and u.pass = extensions.crypt(p_pass, u.pass) then
    update forge.users set fails = 0, locked = null, seen = now() where id = u.id; return 'ok';
  end if;
  update forge.users set fails = case when u.fails >= 7 then 0 else u.fails + 1 end,
    locked = case when u.fails >= 7 then now() + interval '5 minutes' end where id = u.id;
  return 'wrong';
end $$;

create or replace function public.dd_register(p_name text, p_pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id bigint;
begin
  if p_name is null or p_name !~ '^[\u4e00-\u9fa5A-Za-z0-9_]{2,12}$' then return '{"err":"name"}'; end if;
  if p_pass is null or char_length(p_pass) < 8 or octet_length(p_pass) > 72 then return '{"err":"pass"}'; end if;
  if (select count(*) from forge.users where made > now() - interval '1 hour') >= 200 then return '{"err":"busy"}'; end if;
  insert into forge.users(key, name, pass) values (lower(p_name), p_name, extensions.crypt(p_pass, extensions.gen_salt('bf', 10)))
    on conflict (key) do nothing returning id into v_id;
  if v_id is null then return '{"err":"taken"}'; end if;
  return jsonb_build_object('name', p_name, 'token', forge.issue(v_id), 'rev', 0, 'data', '{}'::jsonb);
end $$;

create or replace function public.dd_login(p_name text, p_pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r text := forge.check_pass(p_name, p_pass); u forge.users;
begin
  if r <> 'ok' then return jsonb_build_object('err', r); end if;
  select * into u from forge.users where key = lower(p_name);
  return jsonb_build_object('name', u.name, 'token', forge.issue(u.id), 'rev', u.rev, 'data', u.data);
end $$;

create or replace function public.dd_load(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u forge.users;
begin
  update forge.users set seen = now() where id = forge.who(p_token) returning * into u;
  if not found then return '{"err":"auth"}'; end if;
  return jsonb_build_object('name', u.name, 'rev', u.rev, 'data', u.data);
end $$;

-- 版本号对不上，说明别的设备刚存过：不覆盖，把新的交回去合并
create or replace function public.dd_save(p_token text, p_rev int, p_data jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u forge.users;
begin
  select * into u from forge.users where id = forge.who(p_token) for update;
  if not found then return '{"err":"auth"}'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 30000 then return '{"err":"size"}'; end if;
  if u.rev <> p_rev or p_rev is null then return jsonb_build_object('err', 'old', 'rev', u.rev, 'data', u.data); end if;
  update forge.users set data = p_data, rev = u.rev + 1, seen = now() where id = u.id;
  return jsonb_build_object('rev', u.rev + 1);
end $$;

create or replace function public.dd_logout(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin delete from forge.tokens where hash = extensions.digest(coalesce(p_token, ''), 'sha256'); return '{}'; end $$;

create or replace function public.dd_delete(p_token text, p_pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id bigint := forge.who(p_token); r text;
begin
  if v_id is null then return '{"err":"auth"}'; end if;
  r := forge.check_pass((select key from forge.users where id = v_id), p_pass);
  if r <> 'ok' then return jsonb_build_object('err', r); end if;
  delete from forge.users where id = v_id; return '{}';
end $$;

revoke all on all functions in schema forge from public;
revoke all on function public.dd_register(text, text), public.dd_login(text, text), public.dd_load(text), public.dd_save(text, int, jsonb), public.dd_logout(text), public.dd_delete(text, text) from public;
grant usage on schema public to anon;
grant execute on function public.dd_register(text, text), public.dd_login(text, text), public.dd_load(text), public.dd_save(text, int, jsonb), public.dd_logout(text), public.dd_delete(text, text) to anon;
notify pgrst, 'reload schema';
select '好了，账号功能已经装好' as 结果;
