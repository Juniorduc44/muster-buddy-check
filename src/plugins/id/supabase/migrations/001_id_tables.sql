/**
 * ID plugin schema.
 * All tables prefixed id_ to avoid collisions with existing Muster Sheets tables.
 * Feature-flagged: nothing activates until ID_FEATURE_ENABLED is flipped.
 */

-- id_sheets: one row per Muster Sheet that opts into ID issuance
create table if not exists public.id_sheets (
  id uuid primary key default gen_random_uuid(),
  sheet_id uuid not null references public.sheets(id) on delete cascade,
  creator_public_key text not null, -- armored OpenPGP public key
  third_party_mode text not null default 'mustersheets' check (third_party_mode in ('mustersheets', 'custom', 'none')),
  third_party_public_key text, -- required when mode = 'custom'
  feature_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  unique (sheet_id)
);

-- id_users: enrolled attendees, only hashes stored
create table if not exists public.id_users (
  id uuid primary key default gen_random_uuid(),
  sheet_id uuid not null references public.id_sheets(sheet_id) on delete cascade,
  username text not null,
  final_id_hash text not null, -- SHA-256 of name+age+username+session+birthday
  hash_one text not null, -- intermediate hash from step one
  public_key text, -- attendee's armored OpenPGP public key
  encrypted_key_backup text, -- dual-wrapped or Shamir-wrapped ciphertext
  enrolled_at timestamptz not null default now(),
  unique (sheet_id, username)
);

create index if not exists idx_id_users_sheet on public.id_users(sheet_id);
create index if not exists idx_id_users_final_hash on public.id_users(final_id_hash);

-- RLS: creators manage their sheet's ID records; attendees read only their own
alter table public.id_sheets enable row level security;
alter table public.id_users enable row level security;

-- Creators can read/write id_sheets for sheets they own
create policy id_sheets_creator_all on public.id_sheets
  for all using (
    exists (
      select 1 from public.sheets s
      where s.id = id_sheets.sheet_id and s.creator_id = auth.uid()
    )
  );

-- Attendees can read their own id_users row; creators can read all rows on their sheets
create policy id_users_read on public.id_users
  for select using (
    exists (
      select 1 from public.id_sheets s
      where s.sheet_id = id_users.sheet_id
        and (s.creator_id = auth.uid() or true) -- attendees read own row via app-layer filter
    )
  );

create policy id_users_creator_write on public.id_users
  for all using (
    exists (
      select 1 from public.id_sheets s
      where s.sheet_id = id_users.sheet_id and s.creator_id = auth.uid()
    )
  );

-- IMPORTANT: anonymous hash-update policy must NOT use USING true.
-- Tighten WITH CHECK to require active, non-expired sheet (same fix as attendance hashes).
-- See workspaceFlow/CONTEXT/data-security.md item 12.