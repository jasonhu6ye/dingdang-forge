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
  r := jsonb_build_object('name', me.name, 'fv', me.fv, 'cv', me.cv, 'gifts', me.gifts, 'inv', inv, 'nw', (select count(*) from forge.notes n where n.dst = me.id and n.src <> me.id and n.made > me.nseen),
    'mw', (select count(*) from forge.links l join forge.moms m on m.uid = case when l.a = me.id then l.b else l.a end where l.ok and (l.a = me.id or l.b = me.id) and m.made > me.mseen)
      + (select count(*) from forge.moms m join forge.momsays c on c.mid = m.id where m.uid = me.id and c.uid <> me.id and c.made > me.mseen)
      + (select count(*) from forge.moms m join forge.momlikes c on c.mid = m.id where m.uid = me.id and c.uid <> me.id and c.made > me.mseen),
    'asks', (select coalesce(jsonb_agg(u.name order by l.made), '[]') from forge.links l join forge.users u on u.id = l.asker where (l.a = me.id or l.b = me.id) and not l.ok and l.asker <> me.id));
  if p_full then
    r := r || jsonb_build_object(
      'sent', (select coalesce(jsonb_agg(u.name order by l.made), '[]') from forge.links l join forge.users u on u.id = case when l.a = me.id then l.b else l.a end where l.asker = me.id and not l.ok),
      'list', (select coalesce(jsonb_agg(jsonb_build_object('name', u.name, 'fv', u.fv, 'cv', u.cv, 'on', coalesce(u.ping > now() - interval '75 seconds', false), 'room', case when u.ping > now() - interval '75 seconds' then u.room else '' end,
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

-- ---------- 恢复码、留言板、赛季榜、公会 ----------
alter table forge.users add column if not exists rc bytea;                           -- 恢复码的哈希，看不到原文
alter table forge.users add column if not exists rcf int not null default 0;
alter table forge.users add column if not exists rcl timestamptz;
alter table forge.users add column if not exists nseen timestamptz not null default now();   -- 上次看自己留言板的时间
alter table forge.users add column if not exists gpaid int not null default 0;       -- 领过公会奖励的那一周
create table if not exists forge.notes (
  id bigint generated always as identity primary key,
  dst bigint not null references forge.users(id) on delete cascade,
  src bigint not null references forge.users(id) on delete cascade,
  kind int not null default 0, body text not null default '', made timestamptz not null default now()   -- kind 0 留言，1 送花
);
create index if not exists notes_dst on forge.notes(dst, made desc);
create index if not exists notes_src on forge.notes(src, dst, made);
create table if not exists forge.visits (
  dst bigint not null references forge.users(id) on delete cascade,
  src bigint not null references forge.users(id) on delete cascade,
  made timestamptz not null default now(), primary key (dst, src)
);
create table if not exists forge.guilds (
  id bigint generated always as identity primary key, key text not null unique, name text not null, code text not null unique,
  leader bigint references forge.users(id) on delete set null, note text not null default '', exp int not null default 0,
  bwk int not null default 0, bhp int not null default 0, bmax int not null default 1, made timestamptz not null default now()
);
create table if not exists forge.members (
  uid bigint primary key references forge.users(id) on delete cascade, gid bigint not null references forge.guilds(id) on delete cascade,
  exp int not null default 0, wk int not null default 0, dmg int not null default 0, day date not null default current_date, today int not null default 0, made timestamptz not null default now()
);
create index if not exists members_gid on forge.members(gid);
create index if not exists visits_src on forge.visits(src);
alter table forge.notes enable row level security;
alter table forge.visits enable row level security;
alter table forge.guilds enable row level security;
alter table forge.members enable row level security;

-- 生成新的恢复码，旧的作废；要先输对密码
create or replace function public.dd_code_new(p_token text, p_pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me bigint := forge.who(p_token); r text; c text;
begin
  if me is null then return '{"err":"auth"}'; end if;
  r := forge.check_pass((select key from forge.users where id = me), p_pass); if r <> 'ok' then return jsonb_build_object('err', r); end if;
  c := upper(encode(extensions.gen_random_bytes(8), 'hex'));
  update forge.users set rc = extensions.digest(c, 'sha256'), rcf = 0, rcl = null where id = me;
  return jsonb_build_object('code', c);
end $$;

-- 用恢复码换新密码：连错5次锁10分钟；成功后所有设备要重新登录，恢复码作废
create or replace function public.dd_recover(p_name text, p_code text, p_pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u forge.users; c text := upper(regexp_replace(left(coalesce(p_code, ''), 60), '[^0-9A-Fa-f]', '', 'g'));
begin
  if p_pass is null or char_length(p_pass) < 8 or octet_length(p_pass) > 72 then return '{"err":"pass"}'; end if;
  select * into u from forge.users where key = lower(p_name) for update;
  if not found then return '{"err":"code"}'; end if;
  if u.rcl > now() then return '{"err":"locked"}'; end if;
  if u.rc is null or u.rc <> extensions.digest(c, 'sha256') then
    update forge.users set rcf = case when u.rcf >= 4 then 0 else u.rcf + 1 end, rcl = case when u.rcf >= 4 then now() + interval '10 minutes' end where id = u.id;
    return '{"err":"code"}';
  end if;
  update forge.users set pass = extensions.crypt(p_pass, extensions.gen_salt('bf', 10)), rc = null, rcf = 0, rcl = null, fails = 0, locked = null where id = u.id;
  delete from forge.tokens where uid = u.id;
  return jsonb_build_object('name', u.name, 'token', forge.issue(u.id), 'rev', u.rev, 'data', u.data);
end $$;

-- 留言板，只有好友能看能写。p_act：list 看，add 留言，flower 送花，del 删除（p_body 放编号）
create or replace function public.dd_note(p_token text, p_name text, p_act text, p_body text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me bigint := forge.who(p_token); d bigint; b text := btrim(regexp_replace(coalesce(p_body, ''), '[[:cntrl:]<>]', '', 'g')); v_seen timestamptz;
begin
  if me is null then return '{"err":"auth"}'; end if;
  select id into d from forge.users where key = lower(p_name);
  if d is null or (d <> me and not exists(select 1 from forge.links l where l.a = least(me, d) and l.b = greatest(me, d) and l.ok)) then return '{"err":"none"}'; end if;
  perform 1 from forge.users where id = me for update;
  if p_act = 'add' then
    if char_length(b) < 1 or char_length(b) > 60 then return '{"err":"long"}'; end if;
    if (select count(*) from forge.notes n where n.src = me and n.dst = d and n.kind = 0 and n.made > now() - interval '1 day') >= 10 then return '{"err":"many"}'; end if;
    insert into forge.notes(dst, src, body) values (d, me, b);
    delete from forge.notes where id in (select n.id from forge.notes n where n.dst = d and n.kind = 0 order by n.made desc offset 100);
  elsif p_act = 'flower' then
    if d = me then return '{"err":"self"}'; end if;
    if exists(select 1 from forge.notes n where n.src = me and n.dst = d and n.kind = 1 and n.made >= current_date) then return '{"err":"done"}'; end if;
    insert into forge.notes(dst, src, kind) values (d, me, 1);
  elsif p_act = 'del' then
    if p_body ~ '^\d{1,15}$' then delete from forge.notes n where n.id = p_body::bigint and n.dst = d and (n.src = me or d = me); end if;
  end if;
  if d <> me then insert into forge.visits(dst, src) values (d, me) on conflict (dst, src) do update set made = now(); 
  else update forge.users u set nseen = now() from (select nseen as old from forge.users where id = me) o where u.id = me returning o.old into v_seen; end if;
  return jsonb_build_object(
    'fl', (select count(*) from forge.notes n where n.dst = d and n.kind = 1),
    'today', exists(select 1 from forge.notes n where n.src = me and n.dst = d and n.kind = 1 and n.made >= current_date),
    'list', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'n', x.name, 'k', x.kind, 'b', x.body, 'ago', floor(extract(epoch from now() - x.made) / 60), 'del', x.src = me or d = me, 'nw', x.made > v_seen and x.src <> me) order by x.made desc), '[]')
      from (select n.*, u.name from forge.notes n join forge.users u on u.id = n.src where n.dst = d order by n.made desc limit 40) x),
    'vis', case when d = me then (select coalesce(jsonb_agg(jsonb_build_object('n', x.name, 'ago', floor(extract(epoch from now() - x.made) / 60)) order by x.made desc), '[]')
      from (select v.made, u.name from forge.visits v join forge.users u on u.id = v.src where v.dst = me order by v.made desc limit 12) x) end);
end $$;

-- 本赛季全服前50名
create or replace function public.dd_board(p_token text, p_sea int) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me bigint := forge.who(p_token);
begin
  if me is null then return '{"err":"auth"}'; end if;
  return (with s as (select u.id, u.name, case when u.data #>> '{profile,rp}' ~ '^\d{1,5}$' then (u.data #>> '{profile,rp}')::int else 0 end as rp from forge.users u where u.data #>> '{profile,sea}' = p_sea::text),
    r as (select s.*, rank() over (order by s.rp desc) as k from s where s.rp > 0)
    select jsonb_build_object('me', (select k from r where id = me), 'list', (select coalesce(jsonb_agg(jsonb_build_object('name', t.name, 'rp', t.rp) order by t.k, t.name), '[]') from (select * from r order by k, name limit 50) t)));
end $$;

-- 眼力榜（翻个底朝天）：ze 无尽最多几单，zs 闯关总星数，zd 今天的每日一翻用时（越少越好）
create or replace function public.dd_eyes(p_token text, p_kind text, p_day int) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me bigint := forge.who(p_token);
begin
  if me is null then return '{"err":"auth"}'; end if;
  return (with s as (select u.id, u.name, case p_kind
      when 'ze' then case when u.data #>> '{profile,ze}' ~ '^\d{1,4}$' then (u.data #>> '{profile,ze}')::int else 0 end
      when 'zs' then (select coalesce(sum(least(x.v::int, 3)), 0)::int from jsonb_array_elements_text(case when jsonb_typeof(u.data #> '{profile,zs}') = 'array' then u.data #> '{profile,zs}' else '[]' end) with ordinality x(v, i) where x.v ~ '^\d$' and x.i <= 120)
      else case when u.data #>> '{profile,zd,0}' = p_day::text and u.data #>> '{profile,zd,1}' ~ '^\d{4,7}$' then (u.data #>> '{profile,zd,1}')::int else 0 end end as v from forge.users u),
    r as (select s.*, rank() over (order by case when p_kind = 'zd' then s.v else -s.v end) as k from s where s.v > 0)
    select jsonb_build_object('me', (select k from r where id = me), 'list', (select coalesce(jsonb_agg(jsonb_build_object('name', t.name, 'v', t.v, 'k', t.k) order by t.k, t.name), '[]') from (select * from r order by k, name limit 50) t)));
end $$;

-- 公会。等级 = 1 + 根号(经验/500)；妖王每周一刷新，血量看人数和等级
create or replace function forge.guild_lv(p_exp int) returns int language sql immutable set search_path = '' as $$ select 1 + floor(sqrt(p_exp / 500.0))::int $$;
create or replace function forge.week() returns int language sql stable set search_path = '' as $$ select ((current_date - date '1970-01-05') / 7)::int $$;
create or replace function public.dd_guild(p_token text, p_act text, p_arg text, p_n int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me bigint := forge.who(p_token); m forge.members; g forge.guilds; w int := forge.week(); t bigint; k int; pay int := 0; c text;
begin
  if me is null then return '{"err":"auth"}'; end if;
  perform 1 from forge.users where id = me for update;
  select * into m from forge.members where uid = me;
  if p_act in ('make', 'join') and m.uid is not null then return '{"err":"in"}'; end if;
  if p_act = 'make' then
    if p_arg is null or p_arg !~ '^[\u4e00-\u9fa5A-Za-z0-9_]{2,8}$' then return '{"err":"name"}'; end if;
    c := upper(encode(extensions.gen_random_bytes(4), 'hex'));
    insert into forge.guilds(key, name, code, leader) values (lower(p_arg), p_arg, c, me) on conflict do nothing returning * into g;
    if g.id is null then return '{"err":"taken"}'; end if;
    insert into forge.members(uid, gid) values (me, g.id);
  elsif p_act = 'join' then
    select * into g from forge.guilds where code = upper(btrim(coalesce(p_arg, ''))) for update;
    if g.id is null then return '{"err":"none"}'; end if;
    if (select count(*) from forge.members where gid = g.id) >= 20 then return '{"err":"full"}'; end if;
    insert into forge.members(uid, gid) values (me, g.id);
  end if;
  select * into m from forge.members where uid = me; if m.uid is null then return '{"g":null}'; end if;
  select * into g from forge.guilds where id = m.gid for update;
  if p_act = 'leave' then
    delete from forge.members where uid = me;
    if not exists(select 1 from forge.members where gid = g.id) then delete from forge.guilds where id = g.id;
    elsif g.leader = me then update forge.guilds set leader = (select uid from forge.members where gid = g.id order by exp desc, made limit 1) where id = g.id; end if;
    return '{"g":null}';
  end if;
  if g.leader is null then update forge.guilds set leader = (select uid from forge.members where gid = g.id order by exp desc, made limit 1) where id = g.id returning * into g; end if;
  if g.bwk <> w then
    k := (800 + 300 * forge.guild_lv(g.exp)) * greatest(2, (select count(*)::int from forge.members where gid = g.id));
    update forge.guilds set bwk = w, bhp = k, bmax = k where id = g.id returning * into g;
  end if;
  if p_act in ('kick', 'lead', 'note') and g.leader <> me then return '{"err":"lead"}'; end if;
  if p_act in ('kick', 'lead') then
    select x.uid into t from forge.members x join forge.users u on u.id = x.uid where x.gid = g.id and u.key = lower(p_arg) and x.uid <> me; if t is null then return '{"err":"none"}'; end if;
    if p_act = 'kick' then delete from forge.members where uid = t; else update forge.guilds set leader = t where id = g.id returning * into g; end if;
  elsif p_act = 'note' then update forge.guilds set note = left(btrim(regexp_replace(coalesce(p_arg, ''), '[[:cntrl:]<>]', '', 'g')), 40) where id = g.id returning * into g;
  elsif p_act = 'hit' and p_n > 0 then   -- 次数由网页上报，所以每次最多200，每人每天最多600
    k := least(p_n, 200, 600 - case when m.day = current_date then m.today else 0 end);
    if k > 0 then
      update forge.members set exp = exp + k, dmg = case when wk = w then dmg else 0 end + k, wk = w, today = case when day = current_date then today else 0 end + k, day = current_date where uid = me returning * into m;
      update forge.guilds set exp = exp + k, bhp = greatest(0, bhp - k) where id = g.id returning * into g;
    end if;
  elsif p_act = 'claim' then
    if g.bhp > 0 or m.wk <> w or m.dmg < 1 then return '{"err":"wait"}'; end if;
    update forge.users set gpaid = w where id = me and gpaid <> w; if not found then return '{"err":"done"}'; end if;
    pay := 80 + 20 * least(10, forge.guild_lv(g.exp));
  end if;
  return jsonb_build_object('pay', pay,
    'g', jsonb_build_object('name', g.name, 'code', g.code, 'note', g.note, 'exp', g.exp, 'lv', forge.guild_lv(g.exp), 'wk', w, 'hp', g.bhp, 'max', g.bmax, 'lead', g.leader = me,
      'can', g.bhp = 0 and m.wk = w and m.dmg > 0 and (select gpaid from forge.users where id = me) <> w, 'got', (select gpaid from forge.users where id = me) = w),
    'm', (select jsonb_agg(jsonb_build_object('n', u.name, 'e', x.exp, 'd', case when x.wk = w then x.dmg else 0 end, 'l', x.uid = g.leader, 'on', coalesce(u.ping > now() - interval '75 seconds', false)) order by case when x.wk = w then x.dmg else 0 end desc, x.exp desc)
      from forge.members x join forge.users u on u.id = x.uid where x.gid = g.id));
end $$;

-- ---------- 朋友圈 ----------
-- 只有自己和好友看得到；照片单独存，看的时候才下载。每人留最新30条
alter table forge.users add column if not exists mseen timestamptz not null default now();   -- 上次看朋友圈的时间
create table if not exists forge.moms (
  id bigint generated always as identity primary key, uid bigint not null references forge.users(id) on delete cascade,
  body text not null default '', pics int not null default 0, made timestamptz not null default now()
);
create table if not exists forge.mompics (mid bigint not null references forge.moms(id) on delete cascade, i int not null, img text not null, primary key (mid, i));
create table if not exists forge.momlikes (
  mid bigint not null references forge.moms(id) on delete cascade, uid bigint not null references forge.users(id) on delete cascade, made timestamptz not null default now(), primary key (mid, uid)
);
create table if not exists forge.momsays (
  id bigint generated always as identity primary key, mid bigint not null references forge.moms(id) on delete cascade,
  uid bigint not null references forge.users(id) on delete cascade, body text not null, made timestamptz not null default now()
);
create index if not exists moms_uid on forge.moms(uid, id desc);
create index if not exists momlikes_uid on forge.momlikes(uid);
create index if not exists momsays_mid on forge.momsays(mid, id);
create index if not exists momsays_uid on forge.momsays(uid, made);
alter table forge.moms enable row level security;
alter table forge.mompics enable row level security;
alter table forge.momlikes enable row level security;
alter table forge.momsays enable row level security;

-- 是不是自己或好友
create or replace function forge.pal(p_a bigint, p_b bigint) returns boolean language sql stable set search_path = '' as $$
  select p_a = p_b or exists(select 1 from forge.links where a = least(p_a, p_b) and b = greatest(p_a, p_b) and ok)
$$;
-- 一条朋友圈；别人的点赞和评论，只显示和我也是好友的
create or replace function forge.mom_json(p_me bigint, p_id bigint) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'n', u.name, 'k', u.data #>> '{profile,nk}', 'b', m.body, 'pics', m.pics, 'ago', floor(extract(epoch from now() - m.made) / 60), 'me', m.uid = p_me,
    'liked', exists(select 1 from forge.momlikes l where l.mid = m.id and l.uid = p_me),
    'likes', (select coalesce(jsonb_agg(jsonb_build_object('n', v.name, 'k', v.data #>> '{profile,nk}') order by l.made), '[]') from forge.momlikes l join forge.users v on v.id = l.uid where l.mid = m.id and forge.pal(p_me, l.uid)),
    'says', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'n', v.name, 'k', v.data #>> '{profile,nk}', 'b', c.body, 'del', c.uid = p_me or m.uid = p_me) order by c.id), '[]') from forge.momsays c join forge.users v on v.id = c.uid where c.mid = m.id and (m.uid = p_me or forge.pal(p_me, c.uid))))
  from forge.moms m join forge.users u on u.id = m.uid where m.id = p_id
$$;

-- p_act：list 看（p_name 空着是全部好友，p_id 是从哪条往前翻），add 发，del 删，like 点赞或取消，say 评论，unsay 删评论
create or replace function public.dd_mom(p_token text, p_act text, p_name text, p_id bigint, p_body text, p_pics jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me bigint := forge.who(p_token); d bigint; m forge.moms; n int; b text := btrim(regexp_replace(coalesce(p_body, ''), '[\x01-\x09\x0B-\x1F<>]', '', 'g'), E' \n');
begin
  if me is null then return '{"err":"auth"}'; end if;
  if p_act = 'list' then
    if p_name is not null then
      select id into d from forge.users where key = lower(p_name); if d is null or not forge.pal(me, d) then return '{"err":"none"}'; end if;
    elsif p_id is null then update forge.users set mseen = now() where id = me; end if;
    return jsonb_build_object('list', (select coalesce(jsonb_agg(forge.mom_json(me, x.id) order by x.id desc), '[]') from (select id from forge.moms
      where uid in (select d where d is not null union all select me where d is null union all select case when l.a = me then l.b else l.a end from forge.links l where d is null and l.ok and (l.a = me or l.b = me))
        and (p_id is null or id < p_id) order by id desc limit 10) x));
  end if;
  perform 1 from forge.users where id = me for update;      -- 同一个人的操作排队，数量上限才准
  if p_act = 'add' then
    if p_pics is not null and jsonb_typeof(p_pics) <> 'array' then return '{"err":"pic"}'; end if;
    n := coalesce(jsonb_array_length(p_pics), 0);
    if char_length(b) > 200 or (b = '' and n = 0) then return '{"err":"long"}'; end if;
    if n > 9 or (n > 3 and length(p_pics::text) > 520000) or exists(select 1 from jsonb_array_elements_text(coalesce(p_pics, '[]')) x(v) where v is null or length(v) > 70000 or v !~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$') then return '{"err":"pic"}'; end if;
    if (select count(*) from forge.moms where uid = me and made > now() - interval '1 day') >= 10 then return '{"err":"many"}'; end if;
    insert into forge.moms(uid, body, pics) values (me, b, n) returning * into m;
    insert into forge.mompics select m.id, x.o - 1, x.v from jsonb_array_elements_text(coalesce(p_pics, '[]')) with ordinality x(v, o);
    delete from forge.moms where id in (select id from forge.moms where uid = me order by id desc offset 30);
    return jsonb_build_object('p', forge.mom_json(me, m.id));
  end if;
  if p_act = 'unsay' then
    delete from forge.momsays c using forge.moms x where c.id = p_id and x.id = c.mid and (c.uid = me or x.uid = me) returning x.* into m;
    if m.id is null then return '{"err":"gone"}'; end if; return jsonb_build_object('p', forge.mom_json(me, m.id));
  end if;
  select * into m from forge.moms where id = p_id; if m.id is null or not forge.pal(me, m.uid) then return '{"err":"gone"}'; end if;
  if p_act = 'del' then
    if m.uid <> me then return '{"err":"gone"}'; end if; delete from forge.moms where id = m.id; return '{"ok":"del"}';
  elsif p_act = 'like' then
    delete from forge.momlikes where mid = m.id and uid = me; if not found then insert into forge.momlikes(mid, uid) values (m.id, me); end if;
  elsif p_act = 'say' then
    if char_length(b) < 1 or char_length(b) > 60 then return '{"err":"say"}'; end if;
    if (select count(*) from forge.momsays where uid = me and made > now() - interval '1 day') >= 100 or (select count(*) from forge.momsays where mid = m.id) >= 100 then return '{"err":"many"}'; end if;
    insert into forge.momsays(mid, uid, body) values (m.id, me, b);
  end if;
  return jsonb_build_object('p', forge.mom_json(me, m.id));
end $$;
create or replace function public.dd_mom_pic(p_token text, p_id bigint, p_i int) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me bigint := forge.who(p_token); v text;
begin
  if me is null then return '{"err":"auth"}'; end if;
  select p.img into v from forge.mompics p join forge.moms m on m.id = p.mid where p.mid = p_id and p.i = p_i and forge.pal(me, m.uid);
  if v is null then return '{"err":"gone"}'; end if; return jsonb_build_object('img', v);
end $$;

-- ---------- 主页封面 ----------
-- 一张照片，或者视频取出来的一组小图加一小段原声；h 存显示角色、铺满、位置。只有自己和好友看得到
alter table forge.users add column if not exists cv bigint not null default 0;                -- 封面版本，0 是没有
create table if not exists forge.covers (uid bigint primary key references forge.users(id) on delete cascade, f jsonb not null, h int not null default 0);
alter table forge.covers enable row level security;
-- 完整视频放在存储桶 ddcover 里，文件名是随机的32位；st：up 等着上传，on 正在用，dead 换下来等着删
create table if not exists forge.vids (v text primary key, uid bigint references forge.users(id) on delete set null, st text not null default 'up', made timestamptz not null default now());
alter table forge.vids enable row level security;
alter table forge.covers add column if not exists v text;
-- 换下来、还没删掉的旧视频
create or replace function forge.vid_old(p_uid bigint) returns jsonb language plpgsql set search_path = '' as $$
declare r jsonb;
begin
  if to_regclass('storage.objects') is null then return '[]'; end if;
  execute 'select coalesce(jsonb_agg(x.v), ''[]'') from forge.vids x where x.uid = $1 and x.st = ''dead'' and exists(select 1 from storage.objects o where o.bucket_id = ''ddcover'' and o.name = x.v)' into r using p_uid; return r;
end $$;
-- 存储的权限检查：只有刚领到的文件名能传，只有换下来的能删
create or replace function public.dd_vid_ok(p_v text, p_st text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from forge.vids where v = p_v and st = p_st and (st <> 'up' or made > now() - interval '1 hour'))
$$;
create or replace function public.dd_cover_vid(p_token text, p_act text, p_v text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me bigint := forge.who(p_token); n text; c bigint := floor(extract(epoch from clock_timestamp()) * 10);
begin
  if me is null then return '{"err":"auth"}'; end if; perform 1 from forge.users where id = me for update;
  if p_act = 'new' then
    if (select count(*) from forge.vids where uid = me and made > now() - interval '1 day') >= 20 then return '{"err":"many"}'; end if;
    update forge.vids set st = 'dead' where uid = me and st = 'up'; n := encode(extensions.gen_random_bytes(16), 'hex'); insert into forge.vids(v, uid) values (n, me);
    return jsonb_build_object('v', n, 'del', forge.vid_old(me));
  end if;
  update forge.vids set st = 'on' where v = p_v and uid = me and st = 'up'; if not found then return '{"err":"cover"}'; end if;
  update forge.covers set v = p_v where uid = me; if not found then update forge.vids set st = 'dead' where v = p_v; return '{"err":"cover"}'; end if;
  update forge.users set cv = c where id = me; return jsonb_build_object('cv', c);
end $$;
do $$ begin
  if to_regclass('storage.objects') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('ddcover', 'ddcover', true, 52428800, array['video/*'])
    on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
  drop policy if exists ddcover_up on storage.objects; create policy ddcover_up on storage.objects for insert to anon with check (bucket_id = 'ddcover' and public.dd_vid_ok(name, 'up'));
  drop policy if exists ddcover_see on storage.objects; create policy ddcover_see on storage.objects for select to anon using (bucket_id = 'ddcover' and public.dd_vid_ok(name, 'dead'));
  drop policy if exists ddcover_del on storage.objects; create policy ddcover_del on storage.objects for delete to anon using (bucket_id = 'ddcover' and public.dd_vid_ok(name, 'dead'));
exception when others then raise notice '完整视频没开通：%', sqlerrm; end $$;
create or replace function public.dd_cover_set(p_token text, p_f jsonb, p_h int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me bigint := forge.who(p_token); v bigint := floor(extract(epoch from clock_timestamp()) * 10);
begin
  if me is null then return '{"err":"auth"}'; end if; perform 1 from forge.users where id = me for update;
  if p_f is null then update forge.covers set h = greatest(0, least(coalesce(p_h, 0), 87)) where uid = me; if not found then return '{"err":"cover"}'; end if;
  elsif jsonb_typeof(p_f) <> 'array' then return '{"err":"cover"}';
  elsif jsonb_array_length(p_f) = 0 then delete from forge.covers where uid = me; update forge.vids set st = 'dead' where uid = me and st = 'on'; v := 0;
  else
    if jsonb_array_length(p_f) > 70 or length(p_f::text) > 1700000 or exists(select 1 from jsonb_array_elements_text(p_f) x(s) where s is null or s !~ '^data:(image/jpeg|audio/basic);base64,[A-Za-z0-9+/]+=*$') then return '{"err":"cover"}'; end if;
    insert into forge.covers(uid, f, h) values (me, p_f, greatest(0, least(coalesce(p_h, 0), 87))) on conflict (uid) do update set f = excluded.f, h = excluded.h, v = null; update forge.vids set st = 'dead' where uid = me and st = 'on';
  end if;
  update forge.users set cv = v where id = me; return jsonb_build_object('cv', v, 'del', forge.vid_old(me));
end $$;
create or replace function public.dd_cover_get(p_token text, p_name text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me bigint := forge.who(p_token); d bigint; c jsonb;
begin
  if me is null then return '{"err":"auth"}'; end if; select id into d from forge.users where key = lower(p_name);
  if d is null or not forge.pal(me, d) then return '{"err":"none"}'; end if;
  select jsonb_build_object('f', x.f, 'h', x.h, 'v', x.v) into c from forge.covers x where x.uid = d; return jsonb_build_object('c', c);
end $$;

-- 你画我猜的画册：每人最多12幅，只有自己能读写；时间新的为准
create table if not exists forge.arts(uid bigint primary key references forge.users(id) on delete cascade, at bigint not null, d jsonb not null);
alter table forge.arts enable row level security;
create or replace function public.dd_art(p_token text, p_at bigint, p_data jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me bigint := forge.who(p_token); r jsonb;
begin
  if me is null then return '{"err":"auth"}'; end if;
  if p_data is not null and p_at > 0 and p_at < 1e13 then
    if jsonb_typeof(p_data) <> 'array' or jsonb_array_length(p_data) > 12 or octet_length(p_data::text) > 48000 then return '{"err":"size"}'; end if;
    insert into forge.arts(uid, at, d) values (me, p_at, p_data) on conflict (uid) do update set at = excluded.at, d = excluded.d where forge.arts.at < excluded.at;
  end if;
  select jsonb_build_object('at', a.at, 'data', a.d) into r from forge.arts a where a.uid = me; return coalesce(r, '{"at":0,"data":[]}');
end $$;

-- ---------- 公会对抗赛 ----------
-- 每周一换对手，打开过对抗赛的公会互相配对，等级最接近的优先。分由网页上报，每人每天最多60。
create table if not exists forge.gwar (
  wk int not null, gid bigint not null references forge.guilds(id) on delete cascade, foe bigint references forge.guilds(id) on delete set null,
  pt int not null default 0, made timestamptz not null default now(), primary key (wk, gid)
);
create table if not exists forge.gwarm (
  wk int not null, uid bigint not null references forge.users(id) on delete cascade, gid bigint not null references forge.guilds(id) on delete cascade,
  pt int not null default 0, day date not null default current_date, today int not null default 0, paid boolean not null default false, primary key (wk, uid)
);
alter table forge.gwar enable row level security;
alter table forge.gwarm enable row level security;
create or replace function public.dd_gwar(p_token text, p_act text, p_n int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me bigint := forge.who(p_token); g forge.guilds; w int := forge.week(); a forge.gwar; l forge.gwar; m forge.gwarm; f bigint; k int; v int; fp int; pay int := 0; can int := 0;
begin
  if me is null then return '{"err":"auth"}'; end if;
  select x.* into g from forge.guilds x join forge.members y on y.gid = x.id where y.uid = me; if g.id is null then return '{"err":"none"}'; end if;
  insert into forge.gwar(wk, gid) values (w, g.id) on conflict do nothing;
  select * into a from forge.gwar where wk = w and gid = g.id for update;
  if a.foe is null then
    select x.gid into f from forge.gwar x join forge.guilds y on y.id = x.gid where x.wk = w and x.gid <> g.id and x.foe is null order by abs(y.exp - g.exp), x.made limit 1 for update of x skip locked;
    if f is not null then update forge.gwar set foe = g.id where wk = w and gid = f; update forge.gwar set foe = f where wk = w and gid = g.id returning * into a; end if;
  end if;
  if p_act = 'add' and p_n > 0 then
    insert into forge.gwarm(wk, uid, gid) values (w, me, g.id) on conflict do nothing; select * into m from forge.gwarm where wk = w and uid = me for update;
    k := least(p_n, 60, 60 - case when m.day = current_date then m.today else 0 end);
    if k > 0 then
      update forge.gwarm set pt = case when gid = g.id then pt else 0 end + k, gid = g.id, today = case when day = current_date then today else 0 end + k, day = current_date where wk = w and uid = me;
      update forge.gwar set pt = pt + k where wk = w and gid = g.id returning * into a;
    end if;
  end if;
  select * into l from forge.gwar where wk = w - 1 and gid = g.id;
  if l.gid is not null then
    select pt into fp from forge.gwar where wk = w - 1 and gid = l.foe;
    v := case when l.foe is null then 80 when l.pt > coalesce(fp, 0) then 150 when l.pt = coalesce(fp, 0) then 100 else 50 end;
    select * into m from forge.gwarm where wk = w - 1 and uid = me and gid = g.id for update;
    if p_act = 'claim' then
      if m.uid is null or m.pt < 1 then return '{"err":"wait"}'; end if; if m.paid then return '{"err":"done"}'; end if;
      update forge.gwarm set paid = true where wk = w - 1 and uid = me; pay := v;
    elsif m.uid is not null and m.pt > 0 and not m.paid then can := v; end if;
  elsif p_act = 'claim' then return '{"err":"wait"}'; end if;
  return jsonb_build_object('pay', pay, 'pt', a.pt, 'me', coalesce((select pt from forge.gwarm where wk = w and uid = me and gid = g.id), 0),
    'foe', (select jsonb_build_object('n', y.name, 'pt', x.pt) from forge.gwar x join forge.guilds y on y.id = x.gid where x.wk = w and x.gid = a.foe),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('n', t.name, 'pt', t.pt) order by t.pt desc), '[]') from (select u.name, x.pt from forge.gwarm x join forge.users u on u.id = x.uid where x.wk = w and x.gid = g.id and x.pt > 0 order by x.pt desc limit 3) t),
    'last', case when l.gid is null then null else jsonb_build_object('pt', l.pt, 'fpt', coalesce(fp, 0), 'foe', (select name from forge.guilds where id = l.foe), 'can', can) end);
end $$;

-- ---------- 各模式的全服胜率和时长 ----------
-- 每行 [模式编号, 赢没赢, 打了几秒, 是不是单人]，只存总数，不存是谁打的
create table if not exists forge.mstat (md int not null, bot boolean not null, games bigint not null default 0, wins bigint not null default 0, secs bigint not null default 0, primary key (md, bot));
alter table forge.mstat enable row level security;
create or replace function public.dd_mstat(p_token text, p_rows jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if forge.who(p_token) is null then return '{"err":"auth"}'; end if;
  if jsonb_typeof(p_rows) = 'array' and jsonb_array_length(p_rows) between 1 and 30 then
    insert into forge.mstat as t (md, bot, games, wins, secs)
      select q.m, q.b, count(*), sum(q.w), sum(q.s) from (select (e ->> 0)::int m, (e ->> 3) = '1' b, case when e ->> 1 = '1' then 1 else 0 end w, least(3600, (e ->> 2)::int) s
        from jsonb_array_elements(p_rows) e where jsonb_typeof(e) = 'array' and e ->> 0 ~ '^\d{1,2}$' and e ->> 2 ~ '^\d{1,5}$') q where q.m < 60 group by q.m, q.b order by q.m, q.b
      on conflict (md, bot) do update set games = t.games + excluded.games, wins = t.wins + excluded.wins, secs = t.secs + excluded.secs;
  end if;
  return jsonb_build_object('list', (select coalesce(jsonb_agg(jsonb_build_object('m', t.md, 'g', t.g, 'w', t.w, 's', t.s)), '[]') from (select md, sum(games) g, sum(wins) w, sum(secs) s from forge.mstat group by md) t));
end $$;

revoke all on all functions in schema forge from public;
revoke all on function public.dd_register(text, text), public.dd_gwar(text, text, int), public.dd_mstat(text, jsonb), public.dd_art(text, bigint, jsonb), public.dd_mom(text, text, text, bigint, text, jsonb), public.dd_mom_pic(text, bigint, int), public.dd_cover_set(text, jsonb, int), public.dd_cover_get(text, text), public.dd_cover_vid(text, text, text), public.dd_vid_ok(text, text), public.dd_login(text, text), public.dd_load(text), public.dd_save(text, int, jsonb), public.dd_logout(text), public.dd_delete(text, text), public.dd_friends(text, text, boolean), public.dd_friend(text, text, text, text), public.dd_face_set(text, text), public.dd_face_get(text, text), public.dd_rename(text, text), public.dd_code_new(text, text), public.dd_recover(text, text, text), public.dd_note(text, text, text, text), public.dd_board(text, int), public.dd_eyes(text, text, int), public.dd_guild(text, text, text, int) from public;
grant usage on schema public to anon;
grant execute on function public.dd_register(text, text), public.dd_gwar(text, text, int), public.dd_mstat(text, jsonb), public.dd_art(text, bigint, jsonb), public.dd_mom(text, text, text, bigint, text, jsonb), public.dd_mom_pic(text, bigint, int), public.dd_cover_set(text, jsonb, int), public.dd_cover_get(text, text), public.dd_cover_vid(text, text, text), public.dd_vid_ok(text, text), public.dd_login(text, text), public.dd_load(text), public.dd_save(text, int, jsonb), public.dd_logout(text), public.dd_delete(text, text), public.dd_friends(text, text, boolean), public.dd_friend(text, text, text, text), public.dd_face_set(text, text), public.dd_face_get(text, text), public.dd_rename(text, text), public.dd_code_new(text, text), public.dd_recover(text, text, text), public.dd_note(text, text, text, text), public.dd_board(text, int), public.dd_eyes(text, text, int), public.dd_guild(text, text, text, int) to anon;
notify pgrst, 'reload schema';
select '好了，账号、好友、留言板、公会、恢复码、朋友圈、主页封面、画册和公会对抗赛都装好了' as 结果;
