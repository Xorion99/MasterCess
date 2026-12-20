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

-- Proiezioni ricostruibili. La chiave episodio resta stabile durante i replay.
create table if not exists obligations (
  season uuid references seasons not null,
  uid uuid references members not null,
  episode text not null,
  game uuid,
  occurred timestamptz not null,
  code text not null,
  base bigint not null check(base>=0),
  net bigint not null check(net between 0 and base),
  paid bigint not null check(paid between 0 and net),
  food boolean not null,
  voided boolean not null,
  trace jsonb not null,
  check(not food or (code='UNDER_NET' and paid=0)),
  check(not voided or (code='EXTRA' and paid=0)),
  primary key(season,uid,episode)
);
create index if not exists pending_by_member on obligations(season,uid,occurred) where paid<net and not food and not voided;
create index if not exists by_game on obligations(game,uid);
create table if not exists receipts(
  season uuid references seasons not null,
  uid uuid references members not null,
  payment uuid not null unique,
  operator_id uuid references members not null,
  received timestamptz not null,
  original bigint not null check(original>0),
  primary key(season,uid,payment)
);
create index if not exists received_on on receipts(season,received);
create table if not exists allocations(
  season uuid not null,uid uuid not null,episode text not null,payment uuid not null,
  amount bigint not null check(amount>0),
  foreign key(season,uid,episode) references obligations,
  foreign key(season,uid,payment) references receipts,
  primary key(season,uid,episode,payment)
);
create or replace trigger receipt_lock before update or delete on receipts for each row execute function immutable();
alter table obligations enable row level security;
alter table receipts enable row level security;
alter table allocations enable row level security;
revoke all on obligations,receipts,allocations from public;
do $$
declare
  role_name text;
begin
  foreach role_name in array array['anon','authenticated'] loop
    if exists(select from pg_roles where rolname=role_name) then
      execute format('revoke all on members,tokens,attempts,club,seasons,journal,receipts,obligations,allocations from %I',role_name);
    end if;
  end loop;
end$$;
