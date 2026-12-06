-- =====================================================================
--  Il Giovedì di Max — schema database Supabase
--  Da incollare in Supabase > SQL Editor > New query > Run
-- =====================================================================

create type public.user_role as enum ('admin', 'cofounder', 'fedelissimo', 'occasionale', 'ospite');

-- Profili utente (uno per account)
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  username text unique,
  role public.user_role not null default 'ospite',
  created_at timestamptz not null default now()
);

-- Bar
create table public.bars (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  address text not null default '',
  notes text not null default '',
  added_by uuid references public.profiles on delete set null,
  scheduled_date date unique,
  has_foosball boolean not null default false,
  votable boolean not null default true, -- false = serata speciale, niente voti
  created_at timestamptz not null default now()
);

-- Voti: un voto per persona per bar. "scores" è un JSON {categoria: 1..10}
create table public.ratings (
  bar_id uuid references public.bars on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  scores jsonb not null check (
    jsonb_typeof(scores) = 'object'
    and not jsonb_path_exists(scores, '$.* ? (@.type() != "number" || @ < 1 || @ > 10)')
  ),
  comment text not null default '',
  updated_at timestamptz not null default now(),
  primary key (bar_id, user_id)
);

-- Impostazioni (una sola riga)
create table public.settings (
  id int primary key default 1 check (id = 1),
  weights jsonb not null default '{"admin":2,"cofounder":2,"fedelissimo":2,"occasionale":1}',
  foosball_bonus numeric not null default 1
);
insert into public.settings (id) values (1);

-- ---------- funzioni di supporto ----------
create or replace function public.my_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

-- Crea il profilo automaticamente quando nasce un account (ruolo: ospite).
-- Gli account li crea il fondatore dall'app (funzione "gestione-utenti").
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, username)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'name', ''), split_part(new.email, '@', 1)),
    coalesce(nullif(new.raw_user_meta_data->>'username', ''), split_part(new.email, '@', 1))
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Solo l'admin può cambiare i ruoli (anche via update diretto)
create or replace function public.protect_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() è null per SQL Editor e funzione server: lì è permesso
  if new.role is distinct from old.role and auth.uid() is not null
     and coalesce(public.my_role()::text, '') <> 'admin' then
    raise exception 'Solo l''admin può cambiare i ruoli';
  end if;
  return new;
end $$;

create trigger profiles_protect_role
  before update on public.profiles for each row execute function public.protect_role();

-- Le funzioni interne non devono essere richiamabili dall'esterno
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protect_role() from public, anon, authenticated;
revoke execute on function public.my_role() from public, anon;
grant execute on function public.my_role() to authenticated;

-- ---------- sicurezza (Row Level Security) ----------
alter table public.profiles enable row level security;
alter table public.bars enable row level security;
alter table public.ratings enable row level security;
alter table public.settings enable row level security;

-- Tutti gli utenti registrati vedono tutto
create policy "lettura profili" on public.profiles for select to authenticated using (true);
create policy "lettura bar" on public.bars for select to authenticated using (true);
create policy "lettura voti" on public.ratings for select to authenticated using (true);
create policy "lettura impostazioni" on public.settings for select to authenticated using (true);

-- Profili: ognuno modifica il proprio nome, l'admin tutti
create policy "modifica profilo" on public.profiles for update to authenticated
  using (id = auth.uid() or public.my_role() = 'admin');

-- Bar: chi non è ospite può proporre, solo l'admin modifica/elimina
create policy "proponi bar" on public.bars for insert to authenticated
  with check (public.my_role() in ('admin', 'cofounder', 'fedelissimo', 'occasionale') and added_by = auth.uid());
create policy "admin modifica bar" on public.bars for update to authenticated using (public.my_role() = 'admin');
create policy "admin elimina bar" on public.bars for delete to authenticated using (public.my_role() = 'admin');

-- Voti: chi non è ospite vota il proprio, solo per bar già visitati
create policy "vota" on public.ratings for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.my_role() in ('admin', 'cofounder', 'fedelissimo', 'occasionale')
    and exists (select 1 from public.bars b where b.id = bar_id and b.votable and b.scheduled_date <= current_date)
  );
create policy "cambia voto" on public.ratings for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.my_role() <> 'ospite');
create policy "admin elimina voti" on public.ratings for delete to authenticated
  using (user_id = auth.uid() or public.my_role() = 'admin');

-- Impostazioni: solo admin
create policy "admin impostazioni" on public.settings for update to authenticated using (public.my_role() = 'admin');

-- =====================================================================
--  PRIMO ACCESSO DEL FONDATORE
--  1. Authentication > Users > Add user > Create new user
--       email:    max@giovedi-di-max.example.com   (così entri con "max")
--       password: quella che vuoi  ·  spunta "Auto Confirm User"
--  2. Poi esegui qui sotto (dal SQL Editor il controllo sui ruoli è bypassato):
--
--     update public.profiles set role = 'admin', name = 'Max'
--     where username = 'max';
-- =====================================================================

-- =====================================================================
--  30/11 · Bar proposti senza data. Founder e co-founder li mettono in calendario.
-- =====================================================================
drop policy if exists "proponi bar" on public.bars;
create policy "proponi bar" on public.bars for insert to authenticated
  with check (
    public.my_role() in ('admin', 'cofounder', 'fedelissimo', 'occasionale') and added_by = auth.uid()
    and (scheduled_date is null or public.my_role() in ('admin', 'cofounder'))
  );

drop policy if exists "admin modifica bar" on public.bars;
create policy "calendario bar" on public.bars for update to authenticated
  using (public.my_role() in ('admin', 'cofounder'));

-- I co-founder possono cambiare solo la data
create or replace function public.protect_bar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and coalesce(public.my_role()::text, '') <> 'admin'
     and (to_jsonb(new) - 'scheduled_date') is distinct from (to_jsonb(old) - 'scheduled_date') then
    raise exception 'I co-founder possono cambiare solo la data';
  end if;
  return new;
end $$;
revoke execute on function public.protect_bar() from public, anon, authenticated;
create trigger bars_protect_fields
  before update on public.bars for each row execute function public.protect_bar();

-- =====================================================================
--  03/12 · Nuovo ruolo «Partecipante» (tra fedelissimi e occasionali, peso 1,5)
--  e co-founder con gli stessi poteri del Founder. Il Founder resta intoccabile:
--  solo lui cambia il suo ruolo, lo elimina o nomina un altro Founder.
--  (L'aggiunta al tipo va eseguita da sola, prima del resto.)
-- =====================================================================
alter type public.user_role add value if not exists 'partecipante' before 'occasionale';

update public.settings set weights = weights || '{"partecipante":1.5}' where not weights ? 'partecipante';
alter table public.settings alter column weights
  set default '{"admin":2,"cofounder":2,"fedelissimo":2,"partecipante":1.5,"occasionale":1}';

-- Founder o co-founder?
create or replace function public.is_boss() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() in ('admin', 'cofounder'), false)
$$;
revoke execute on function public.is_boss() from public, anon;
grant execute on function public.is_boss() to authenticated;

create or replace function public.protect_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    if not public.is_boss() then
      raise exception 'Solo Founder e co-founder possono cambiare i ruoli';
    end if;
    if (old.role = 'admin' or new.role = 'admin') and public.my_role() <> 'admin' then
      raise exception 'Solo il Founder può toccare il ruolo di Founder';
    end if;
  end if;
  return new;
end $$;

drop policy if exists "modifica profilo" on public.profiles;
create policy "modifica profilo" on public.profiles for update to authenticated
  using (id = auth.uid() or public.my_role() = 'admin' or (public.my_role() = 'cofounder' and role <> 'admin'));

drop policy if exists "proponi bar" on public.bars;
create policy "proponi bar" on public.bars for insert to authenticated
  with check (
    public.my_role() in ('admin', 'cofounder', 'fedelissimo', 'partecipante', 'occasionale') and added_by = auth.uid()
    and (scheduled_date is null or public.is_boss())
  );
drop policy if exists "admin elimina bar" on public.bars;
create policy "admin elimina bar" on public.bars for delete to authenticated using (public.is_boss());

-- I co-founder ora modificano tutto il bar: il blocco «solo la data» non serve più
drop trigger if exists bars_protect_fields on public.bars;

drop policy if exists "vota" on public.ratings;
create policy "vota" on public.ratings for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.my_role() in ('admin', 'cofounder', 'fedelissimo', 'partecipante', 'occasionale')
    and exists (select 1 from public.bars b where b.id = bar_id and b.votable and b.scheduled_date <= current_date)
  );
drop policy if exists "admin elimina voti" on public.ratings;
create policy "admin elimina voti" on public.ratings for delete to authenticated
  using (user_id = auth.uid() or public.is_boss());

drop policy if exists "admin impostazioni" on public.settings;
create policy "admin impostazioni" on public.settings for update to authenticated using (public.is_boss());

-- ============================================================
--  3/12 · Si vota solo dalle 20 (ora italiana) del giorno della serata
-- ============================================================
drop policy if exists "vota" on public.ratings;
create policy "vota" on public.ratings for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.my_role() in ('admin', 'cofounder', 'fedelissimo', 'partecipante', 'occasionale')
    and exists (
      select 1 from public.bars b
      where b.id = bar_id and b.votable
        and b.scheduled_date + time '20:00' <= (now() at time zone 'Europe/Rome')
    )
  );

-- ============================================================
--  3/12 · Presenze: vota solo chi c'era. I Founders spuntano i presenti.
-- ============================================================
create table if not exists public.attendance (
  bar_id uuid references public.bars on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  marked_by uuid references public.profiles on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (bar_id, user_id)
);
alter table public.attendance enable row level security;

create policy "lettura presenze" on public.attendance for select to authenticated using (true);
create policy "segna presenti" on public.attendance for insert to authenticated with check (public.is_boss());
create policy "togli presenti" on public.attendance for delete to authenticated using (public.is_boss());

-- Chi ha già votato le serate passate risulta presente
insert into public.attendance (bar_id, user_id, marked_by)
  select bar_id, user_id, null from public.ratings
  on conflict do nothing;

drop policy if exists "vota" on public.ratings;
create policy "vota" on public.ratings for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.my_role() in ('admin', 'cofounder', 'fedelissimo', 'partecipante', 'occasionale')
    and exists (
      select 1 from public.bars b
      where b.id = bar_id and b.votable
        and b.scheduled_date + time '20:00' <= (now() at time zone 'Europe/Rome')
    )
    and exists (select 1 from public.attendance a where a.bar_id = ratings.bar_id and a.user_id = auth.uid())
  );

-- ============================================================
--  3/12 · Peso delle categorie di voto (chiave categoria -> peso; manca = 1)
-- ============================================================
alter table public.settings add column if not exists category_weights jsonb not null default '{}';

-- ============================================================
--  3/12 · Ruolo «Fedelissimo ombra» (i fidanzati): c'è, ma non vota né propone bar.
--  Le regole di voto e dei bar elencano i ruoli ammessi, quindi «ombra» resta fuori da solo.
-- ============================================================
alter type public.user_role add value if not exists 'ombra' before 'ospite';
-- (a parte: il nuovo valore dell'enum si può usare solo dopo il commit)
drop policy if exists "cambia voto" on public.ratings;
create policy "cambia voto" on public.ratings for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.my_role() not in ('ospite', 'ombra'));

-- ============================================================
--  3/12 · Voti privati: i voti singoli li vede solo Max (admin), ognuno vede il proprio.
--  Il punteggio dei bar lo calcola il database (bar_scores), senza mostrare chi ha votato cosa.
-- ============================================================
drop policy if exists "lettura voti" on public.ratings;
create policy "lettura voti" on public.ratings for select to authenticated
  using (user_id = auth.uid() or public.my_role() = 'admin');

-- Media pesata per ruolo di ogni categoria, per bar (stesse regole di src/lib/scoring.ts)
create or replace function public.bar_scores()
returns table (bar_id uuid, categories jsonb, votes int)
language sql stable security definer set search_path = public as $$
  with w as (
    select r.bar_id, r.scores,
      case when p.role in ('ospite', 'ombra') then 0
           else coalesce((s.weights ->> p.role::text)::numeric,
                         case p.role when 'occasionale' then 1 when 'partecipante' then 1.5 else 2 end)
      end as w
    from public.ratings r
    join public.profiles p on p.id = r.user_id
    cross join public.settings s
  ),
  cat as (
    select w.bar_id, e.key, sum(e.value::numeric * w.w) / sum(w.w) as avg
    from w, jsonb_each_text(w.scores) e
    where w.w > 0
    group by w.bar_id, e.key
  ),
  n as (select r.bar_id, count(*)::int as votes from public.ratings r group by r.bar_id)
  select n.bar_id,
         coalesce((select jsonb_object_agg(c.key, c.avg) from cat c where c.bar_id = n.bar_id), '{}'::jsonb),
         n.votes
  from n
$$;
revoke execute on function public.bar_scores() from public, anon;
grant execute on function public.bar_scores() to authenticated;

-- ============================================================
--  3/12 · I commenti li leggono tutti (con il nome), i voti restano privati.
-- ============================================================
create or replace function public.bar_comments()
returns table (bar_id uuid, user_id uuid, comment text, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.bar_id, r.user_id, r.comment, r.updated_at
  from public.ratings r
  where btrim(r.comment) <> ''
  order by r.updated_at
$$;
revoke execute on function public.bar_comments() from public, anon;
grant execute on function public.bar_comments() to authenticated;

-- ============================================================
--  4/12 · Si vota (e si cambia il voto) dalle 20 del giorno del bar alle 20 del giovedì dopo.
--  Un bar con dei voti non perde più la data (altrimenti sparisce da voti e classifica).
-- ============================================================
create or replace function public.vote_open(p_bar uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.bars b
    where b.id = p_bar and b.votable and b.scheduled_date is not null
      and (now() at time zone 'Europe/Rome') >= b.scheduled_date + time '20:00'
      and (now() at time zone 'Europe/Rome') <  b.scheduled_date + 7 + time '20:00'
  )
$$;

drop policy if exists "vota" on public.ratings;
create policy "vota" on public.ratings for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.my_role() in ('admin', 'cofounder', 'fedelissimo', 'partecipante', 'occasionale')
    and public.vote_open(bar_id)
    and exists (select 1 from public.attendance a where a.bar_id = ratings.bar_id and a.user_id = auth.uid())
  );

drop policy if exists "cambia voto" on public.ratings;
create policy "cambia voto" on public.ratings for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.my_role() not in ('ospite', 'ombra') and public.vote_open(bar_id));

create or replace function public.protect_bar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and coalesce(public.my_role()::text, '') <> 'admin'
     and (to_jsonb(new) - 'scheduled_date') is distinct from (to_jsonb(old) - 'scheduled_date') then
    raise exception 'I co-founder possono cambiare solo la data';
  end if;
  if old.scheduled_date is not null and new.scheduled_date is distinct from old.scheduled_date
     and exists (select 1 from public.ratings r where r.bar_id = old.id) then
    raise exception '% ha già dei voti: la data non si può più cambiare', old.name;
  end if;
  return new;
end $$;

-- 6/12: il trigger era stato staccato il 3/12 e la regola del 4/12 non girava.
--  Ora protect_bar blocca solo la data di un bar votato (i Founders modificano tutto il resto).
create or replace function public.protect_bar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.scheduled_date is not null and new.scheduled_date is distinct from old.scheduled_date
     and exists (select 1 from public.ratings r where r.bar_id = old.id) then
    raise exception '% ha già dei voti: la data non si può più cambiare', old.name;
  end if;
  return new;
end $$;
drop trigger if exists bars_protect_date on public.bars;
create trigger bars_protect_date before update on public.bars for each row execute function public.protect_bar();
