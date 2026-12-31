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

-- ---------- 好友、头像、改名 ----------
alter table forge.users add column if not exists face text not null default '';
alter table forge.users add column if not exists fv int not null default 0;           -- 头像版本，变了别人才重新下载
alter table forge.users add column if not exists ping timestamptz;                    -- 最近一次在线
alter table forge.users add column if not exists room text not null default '';
alter table forge.users add column if not exists gifts int not null default 0;        -- 累计收到的礼包
alter table forge.users add column if not exists renamed timestamptz;
create table if not exists forge.links (
  a bigint not null references forge.users(id) on delete cascade,
  b bigint not null references forge.users(id) on delete cascade,
  asker bigint not null, ok boolean not null default false, bond int not null default 0, made timestamptz not null default now(),
  primary key (a, b), check (a < b)
);
create index if not exists links_b on forge.links(b);
create table if not exists forge.gifts (
  src bigint not null references forge.users(id) on delete cascade,
  dst bigint not null references forge.users(id) on delete cascade,
  day date not null, primary key (src, dst, day)
);
create table if not exists forge.invites (
  dst bigint not null references forge.users(id) on delete cascade,
  src bigint not null references forge.users(id) on delete cascade,
  code text not null, made timestamptz not null default now(), primary key (dst, src)
);
alter table forge.links enable row level security;
alter table forge.gifts enable row level security;
alter table forge.invites enable row level security;

-- 报到并取好友消息；p_full 为真时才带完整好友列表
create or replace function public.dd_friends(p_token text, p_room text, p_full boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me forge.users; r jsonb; inv jsonb;
begin
  update forge.users set ping = now(), room = case when p_room ~ '^\d{4}$' then p_room else '' end where id = forge.who(p_token) returning * into me;
  if not found then return '{"err":"auth"}'; end if;
  with x as (delete from forge.invites i where i.dst = me.id returning i.src, i.code, i.made)
    select coalesce(jsonb_agg(jsonb_build_object('name', u.name, 'code', x.code)), '[]') into inv from x join forge.users u on u.id = x.src where x.made > now() - interval '2 minutes';
  r := jsonb_build_object('name', me.name, 'fv', me.fv, 'gifts', me.gifts, 'inv', inv,
    'asks', (select coalesce(jsonb_agg(u.name order by l.made), '[]') from forge.links l join forge.users u on u.id = l.asker where (l.a = me.id or l.b = me.id) and not l.ok and l.asker <> me.id));
  if p_full then
    r := r || jsonb_build_object(
      'sent', (select coalesce(jsonb_agg(u.name order by l.made), '[]') from forge.links l join forge.users u on u.id = case when l.a = me.id then l.b else l.a end where l.asker = me.id and not l.ok),
      'list', (select coalesce(jsonb_agg(jsonb_build_object('name', u.name, 'fv', u.fv, 'on', coalesce(u.ping > now() - interval '75 seconds', false), 'room', case when u.ping > now() - interval '75 seconds' then u.room else '' end,
        'ago', case when u.ping is null then null else floor(extract(epoch from now() - u.ping) / 60) end, 'bond', l.bond, 'gave', exists(select 1 from forge.gifts g where g.src = me.id and g.dst = u.id and g.day = current_date),
        'p', u.data -> 'profile', 'g', u.data -> 'gallery') order by u.name), '[]')
        from forge.links l join forge.users u on u.id = case when l.a = me.id then l.b else l.a end where (l.a = me.id or l.b = me.id) and l.ok));
  end if;
  return r;
end $$;

-- p_act：add 申请，yes 同意，del 删除或拒绝，gift 送礼，invite 邀请进房
create or replace function public.dd_friend(p_token text, p_act text, p_name text, p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me bigint := forge.who(p_token); f bigint; l forge.links;
begin
  if me is null then return '{"err":"auth"}'; end if;
  perform 1 from forge.users where id = me for update;      -- 同一个人的操作排队，数量上限才准
  select id into f from forge.users where key = lower(p_name);
  if f is null then return '{"err":"none"}'; end if;
  if f = me then return '{"err":"self"}'; end if;
  select * into l from forge.links where a = least(me, f) and b = greatest(me, f) for update;
  if p_act = 'del' then delete from forge.links where a = least(me, f) and b = greatest(me, f); return '{}'; end if;
  if p_act in ('add', 'yes') then
    if l.ok then return '{"err":"already"}'; end if;
    if (select count(*) from forge.links where a = me or b = me) >= 80 and l.a is null then return '{"err":"full"}'; end if;
    if l.a is null then
      if p_act = 'yes' then return '{"err":"gone"}'; end if;
      if (select count(*) from forge.links where (a = f or b = f)) >= 80 then return '{"err":"full"}'; end if;
      insert into forge.links(a, b, asker) values (least(me, f), greatest(me, f), me) on conflict do nothing; return '{"ok":"sent"}';
    end if;
    if l.asker = me then return '{"err":"wait"}'; end if;
    update forge.links set ok = true where a = l.a and b = l.b; return '{"ok":"friend"}';
  end if;
  if l.ok is not true then return '{"err":"none"}'; end if;
  if p_act = 'gift' then
    insert into forge.gifts values (me, f, current_date) on conflict do nothing; if not found then return '{"err":"done"}'; end if;
    delete from forge.gifts where src = me and day < current_date - 2;
    update forge.users set gifts = gifts + 1 where id = f; update forge.links set bond = bond + 1 where a = l.a and b = l.b; return '{"ok":"gift"}';
  end if;
  if p_act = 'invite' then
    if p_code is null or p_code !~ '^\d{4}$' then return '{"err":"code"}'; end if;
    insert into forge.invites values (f, me, p_code, now()) on conflict (dst, src) do update set code = excluded.code, made = now(); return '{"ok":"invite"}';
  end if;
  return '{"err":"act"}';
end $$;

-- 头像：预设 p:角色:底色:边框，或者压缩过的小图片
create or replace function public.dd_face_set(p_token text, p_face text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  if p_face is null or length(p_face) > 14000 or p_face !~ '^(p:[0-5]:[0-7]:[0-4]|i:[0-4]:data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*)$' then return '{"err":"face"}'; end if;
  update forge.users set face = p_face, fv = fv + 1 where id = forge.who(p_token) returning fv into v;
  if v is null then return '{"err":"auth"}'; end if; return jsonb_build_object('fv', v);
end $$;

-- 只能看自己和好友的头像
create or replace function public.dd_face_get(p_token text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me bigint := forge.who(p_token); u forge.users;
begin
  if me is null then return '{"err":"auth"}'; end if; select * into u from forge.users where key = lower(p_name);
  if u.id is null or (u.id <> me and not exists(select 1 from forge.links where a = least(me, u.id) and b = greatest(me, u.id) and ok)) then return '{"err":"none"}'; end if;
  return jsonb_build_object('face', u.face, 'fv', u.fv);
end $$;

-- 改玩家ID，也就是登录名；一天一次
create or replace function public.dd_rename(p_token text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u forge.users;
begin
  select * into u from forge.users where id = forge.who(p_token) for update; if not found then return '{"err":"auth"}'; end if;
  if p_name is null or p_name !~ '^[\u4e00-\u9fa5A-Za-z0-9_]{2,12}$' then return '{"err":"name"}'; end if;
  if p_name = u.name then return jsonb_build_object('name', u.name); end if;
  if u.renamed > now() - interval '1 day' then return '{"err":"soon"}'; end if;
  begin update forge.users set name = p_name, key = lower(p_name), renamed = now() where id = u.id;
  exception when unique_violation then return '{"err":"taken"}'; end;
  return jsonb_build_object('name', p_name);
end $$;

revoke all on all functions in schema forge from public;
revoke all on function public.dd_register(text, text), public.dd_login(text, text), public.dd_load(text), public.dd_save(text, int, jsonb), public.dd_logout(text), public.dd_delete(text, text), public.dd_friends(text, text, boolean), public.dd_friend(text, text, text, text), public.dd_face_set(text, text), public.dd_face_get(text, text), public.dd_rename(text, text) from public;
grant usage on schema public to anon;
grant execute on function public.dd_register(text, text), public.dd_login(text, text), public.dd_load(text), public.dd_save(text, int, jsonb), public.dd_logout(text), public.dd_delete(text, text), public.dd_friends(text, text, boolean), public.dd_friend(text, text, text, text), public.dd_face_set(text, text), public.dd_face_get(text, text), public.dd_rename(text, text) to anon;
notify pgrst, 'reload schema';
select '好了，账号和好友功能已经装好' as 结果;
