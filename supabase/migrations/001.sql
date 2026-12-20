create table if not exists members(
id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 2 and 50),
admin boolean not null default false, coach boolean not null default false,
active boolean not null default true, since timestamptz not null default now(), pin text, photo text,
sound boolean not null default false, seen jsonb not null default '{}');
create unique index if not exists names on members(lower(name));
create table if not exists tokens(hash text primary key,uid uuid not null references members,invite boolean not null, expires timestamptz not null, issued timestamptz default now());
create index if not exists tokens_uid on tokens(uid);
create table if not exists attempts(key text primary key,n int not null,expires timestamptz not null);
create table if not exists club(id int primary key check(id=1),version integer not null default 0, rules jsonb not null, logo text);
create table if not exists seasons(id uuid primary key,closed boolean not null default false,data jsonb not null,check(jsonb_typeof(data)='object'));
create unique index if not exists current_season on seasons(closed) where not closed;
create table if not exists journal(request uuid primary key, actor uuid not null references members, action text not null, season uuid references seasons, stamp timestamptz default now(), changes jsonb not null);
create index if not exists chronology on journal(season,stamp);
create or replace function immutable() returns trigger language plpgsql as $$begin raise exception 'Immutabile';end$$;
create or replace trigger journal_lock before update or delete on journal for each row execute function immutable();
create or replace trigger season_lock before update or delete on seasons for each row when(old.closed) execute function immutable();
do $$declare t text;begin foreach t in array array['members','tokens','attempts','club','seasons','journal'] loop
execute format('alter table %I enable row level security',t);
execute format('revoke all on %I from public',t);
end loop;end$$;
