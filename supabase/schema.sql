-- Taça de Ouro 2027 · Bilhetes. Cole no SQL Editor do Supabase e execute uma vez.
-- Pode ser o MESMO projecto do site do campeonato: os administradores (tabela admins) são partilhados.
-- Pode voltar a executar sem problema (é idempotente).

-- 1) Administradores (já existe se usa o mesmo projecto do site do campeonato)
create table if not exists admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table admins enable row level security;
create or replace function public.is_admin() returns boolean language sql security definer set search_path = public stable
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;
drop policy if exists "ver o proprio" on admins;
create policy "ver o proprio" on admins for select to authenticated using (user_id = auth.uid());

-- 2) Definições editáveis pelos administradores (preço, IBAN, WhatsApp...) — uma única linha
create table if not exists ticket_settings (
  id int primary key default 1 check (id = 1),
  price numeric not null default 0,
  iban text not null default '',
  holder text not null default '',
  bank text not null default '',
  whatsapp text not null default '244933246632',
  note text not null default '',
  updated_at timestamptz not null default now()
);
insert into ticket_settings (id) values (1) on conflict (id) do nothing;

-- 3) Pedidos de bilhete
create table if not exists tickets (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  full_name text not null,
  bi text not null,
  proof_path text not null,
  price numeric,
  status text not null default 'pendente' check (status in ('pendente','aprovado','rejeitado')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users(id) on delete set null,
  phone text,                              -- WhatsApp do comprador (para receber o PDF)
  pdf_path text,                           -- PDF aprovado publicado (bucket bilhetes-pdf)
  is_test boolean not null default false   -- pedidos de teste: ficam fora das estatísticas e da lista final
);
alter table tickets add column if not exists phone text;
alter table tickets add column if not exists pdf_path text;
alter table tickets add column if not exists is_test boolean not null default false;
create index if not exists tickets_bi_idx on tickets (bi);
create index if not exists tickets_status_idx on tickets (status, created_at desc);

alter table ticket_settings enable row level security;
alter table tickets enable row level security;

drop policy if exists "ler definicoes" on ticket_settings;
create policy "ler definicoes" on ticket_settings for select to anon, authenticated using (true);
drop policy if exists "admin definicoes" on ticket_settings;
create policy "admin definicoes" on ticket_settings for all to authenticated using (is_admin()) with check (is_admin());
-- Os pedidos NÃO são legíveis pelo público: só administradores (os compradores usam as funções abaixo)
drop policy if exists "admin bilhetes" on tickets;
create policy "admin bilhetes" on tickets for all to authenticated using (is_admin()) with check (is_admin());

-- 4) Comprador cria um pedido (devolve o código e o preço). Valida os dados no servidor.
drop function if exists public.criar_bilhete(text,text,text);
create or replace function public.criar_bilhete(p_name text, p_bi text, p_proof text, p_phone text)
returns table (o_code text, o_price numeric)
language plpgsql security definer set search_path = public as $$
declare
  v_code text; v_price numeric; n int := 0;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  p_name := regexp_replace(trim(coalesce(p_name,'')), '\s+', ' ', 'g');
  p_bi   := upper(regexp_replace(coalesce(p_bi,''), '\s', '', 'g'));
  p_phone := regexp_replace(coalesce(p_phone,''), '\D', '', 'g');
  if length(p_name) < 5 or length(p_name) > 120 or position(' ' in p_name) = 0 then raise exception 'Nome completo inválido'; end if;
  if p_bi !~ '^[0-9]{9}[A-Z]{2}[0-9]{3}$' then raise exception 'Número de BI inválido'; end if;
  if p_phone !~ '^[0-9]{9,15}$' then raise exception 'WhatsApp inválido'; end if;
  if p_proof is null or p_proof !~ '^[0-9a-f-]{36}\.(jpg|jpeg|png|webp|pdf)$' then raise exception 'Comprovativo inválido'; end if;
  select s.price into v_price from ticket_settings s where s.id = 1;
  loop
    v_code := 'TO-' || (select string_agg(substr(alphabet, 1 + floor(random()*32)::int, 1), '') from generate_series(1,6));
    begin
      insert into tickets (code, full_name, bi, proof_path, price, phone) values (v_code, p_name, p_bi, p_proof, v_price, p_phone);
      exit;
    exception when unique_violation then
      n := n + 1; if n > 10 then raise; end if;
    end;
  end loop;
  return query select v_code, v_price;
end $$;

-- 5) Comprador consulta o seu bilhete: precisa do código E do BI
create or replace function public.consultar_bilhete(p_code text, p_bi text)
returns table (o_code text, o_name text, o_bi text, o_status text, o_price numeric, o_created timestamptz, o_decided timestamptz)
language sql security definer set search_path = public stable as $$
  select code, full_name, bi, status, price, created_at, decided_at from tickets
  where code = upper(trim(p_code)) and bi = upper(regexp_replace(coalesce(p_bi,''), '\s', '', 'g'))
$$;

revoke execute on function public.criar_bilhete(text,text,text,text) from public;
revoke execute on function public.consultar_bilhete(text,text) from public;
grant execute on function public.criar_bilhete(text,text,text,text) to anon, authenticated;
grant execute on function public.consultar_bilhete(text,text) to anon, authenticated;

-- 6) Armazenamento privado dos comprovativos (máx. 5 MB; imagens ou PDF)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprovativos', 'comprovativos', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "enviar comprovativo" on storage.objects;
create policy "enviar comprovativo" on storage.objects for insert to anon, authenticated with check (bucket_id = 'comprovativos');
drop policy if exists "admin ver comprovativos" on storage.objects;
create policy "admin ver comprovativos" on storage.objects for select to authenticated using (bucket_id = 'comprovativos' and public.is_admin());

-- 7) PDFs dos bilhetes aprovados (para enviar ao comprador por WhatsApp).
-- Bucket público, mas só quem tem o link (nome aleatório e impossível de adivinhar) abre o ficheiro; só administradores escrevem/apagam.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bilhetes-pdf', 'bilhetes-pdf', true, 1048576, array['application/pdf'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "admin envia pdf" on storage.objects;
create policy "admin envia pdf" on storage.objects for insert to authenticated with check (bucket_id = 'bilhetes-pdf' and public.is_admin());
drop policy if exists "admin apaga pdf" on storage.objects;
create policy "admin apaga pdf" on storage.objects for delete to authenticated using (bucket_id = 'bilhetes-pdf' and public.is_admin());
drop policy if exists "admin apaga comprovativos" on storage.objects;
create policy "admin apaga comprovativos" on storage.objects for delete to authenticated using (bucket_id = 'comprovativos' and public.is_admin());

-- 8) Se ainda não tem administradores, crie utilizadores em Authentication > Users e autorize-os:
-- insert into admins (user_id) select id from auth.users where email in ('admin1@exemplo.com');

-- 9) Permissões de acesso à API (projectos novos do Supabase já não as dão automaticamente)
grant usage on schema public to anon, authenticated;
grant select on public.ticket_settings to anon, authenticated;
grant insert, update, delete on public.ticket_settings to authenticated;
grant select, insert, update, delete on public.tickets to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
