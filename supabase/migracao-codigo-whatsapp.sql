-- Taça de Ouro 2027 · Bilhetes — MIGRAÇÃO: pedidos só com nome, WhatsApp e comprovativo.
-- O código do bilhete (TO-XXXXXX) é gerado no servidor e enviado ao comprador no WhatsApp quando o pagamento é aprovado;
-- o comprador usa esse código em "Meu bilhete". O BI deixa de ser pedido.
-- Cole no SQL Editor do Supabase e execute UMA vez (pode repetir sem problema). Não apaga pedidos nem comprovativos.
-- Execute isto e publique o site novo logo a seguir (o site antigo deixa de funcionar com as funções novas).

-- 1) Colunas e códigos
-- Código do bilhete (TO-XXXXXX): gerado no servidor, o comprador só o recebe no WhatsApp quando o pagamento é aprovado.
alter table public.tickets add column if not exists code text;
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='tickets' and column_name='code') then
    alter table public.tickets alter column code drop not null;
  end if;
  -- o BI deixa de ser usado (fica opcional nas instalações antigas; nada é apagado)
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='tickets' and column_name='bi') then
    alter table public.tickets alter column bi drop not null;
  end if;
end $$;
drop index if exists tickets_bi_idx;
create index if not exists tickets_phone_idx on public.tickets (phone);

create or replace function public.gen_ticket_code() returns text language plpgsql volatile set search_path = public as $$
declare c text; alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  loop
    c := 'TO-' || (select string_agg(substr(alphabet, 1 + floor(random()*32)::int, 1), '') from generate_series(1,6));
    exit when not exists (select 1 from public.tickets where code = c);
  end loop;
  return c;
end $$;
revoke execute on function public.gen_ticket_code() from public, anon, authenticated;
-- pedidos que ainda não têm código (por exemplo, feitos antes desta versão) recebem um agora
update public.tickets set code = public.gen_ticket_code() where code is null;
create unique index if not exists tickets_code_uidx on public.tickets (code);

-- 2) Comprador cria um pedido: só nome, WhatsApp e comprovativo (devolve o preço). O código do bilhete é gerado aqui, no servidor.
drop function if exists public.criar_bilhete(text,text,text);
drop function if exists public.criar_bilhete(text,text,text,text);
create or replace function public.criar_bilhete(p_name text, p_proof text, p_phone text)
returns table (o_price numeric)
language plpgsql security definer set search_path = public as $$
declare v_price numeric; n int := 0;
begin
  p_name := regexp_replace(trim(coalesce(p_name,'')), '\s+', ' ', 'g');
  p_phone := regexp_replace(coalesce(p_phone,''), '\D', '', 'g');
  if length(p_name) < 5 or length(p_name) > 120 or position(' ' in p_name) = 0 then raise exception 'Nome completo inválido'; end if;
  if p_phone !~ '^[0-9]{9,15}$' then raise exception 'WhatsApp inválido'; end if;
  if p_proof is null or p_proof !~ '^[0-9a-f-]{36}\.(jpg|jpeg|png|webp|pdf)$' then raise exception 'Comprovativo inválido'; end if;
  select s.price into v_price from ticket_settings s where s.id = 1;
  loop
    begin
      insert into tickets (code, full_name, proof_path, price, phone) values (public.gen_ticket_code(), p_name, p_proof, v_price, p_phone);
      exit;
    exception when unique_violation then
      n := n + 1; if n > 10 then raise; end if;
    end;
  end loop;
  return query select v_price;
end $$;

-- 3) Comprador consulta o seu bilhete com o código recebido no WhatsApp
drop function if exists public.consultar_bilhete(text,text);
drop function if exists public.consultar_bilhete(text);
create or replace function public.consultar_bilhete(p_code text)
returns table (o_id uuid, o_code text, o_name text, o_phone text, o_status text, o_price numeric, o_created timestamptz, o_decided timestamptz, o_test boolean)
language sql security definer set search_path = public stable as $$
  select id, code, full_name, phone, status, price, created_at, decided_at, is_test from tickets
  where code = upper(regexp_replace(coalesce(p_code,''), '\s', '', 'g')) and code is not null
$$;

revoke execute on function public.criar_bilhete(text,text,text) from public;
revoke execute on function public.consultar_bilhete(text) from public;
grant execute on function public.criar_bilhete(text,text,text) to anon, authenticated;
grant execute on function public.consultar_bilhete(text) to anon, authenticated;

-- 4) Garantir as permissões de acesso à API
grant usage on schema public to anon, authenticated;
grant select on public.ticket_settings to anon, authenticated;
grant insert, update, delete on public.ticket_settings to authenticated;
grant select, insert, update, delete on public.tickets to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
