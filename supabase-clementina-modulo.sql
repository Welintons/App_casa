-- Módulo da Clementina (Honda CG 125 Fan KS 2012), aprovado em 23/12/2026.
-- Só na conta do Wellington: preferência em usuarios_casa + RLS por dono.
-- Mila continua vendo apenas a caixinha Clementina (compartilhada da casa).
-- Abastecimento/manutenção/depósito passam por RPC transacional e
-- idempotente: módulo, saldo da caixinha e histórico mudam juntos, uma vez só.
-- Retirada maior que o saldo é recusada (nunca deixa a caixinha negativa).

alter table public.usuarios_casa
    add column if not exists mostrar_clementina boolean not null default false;

update public.usuarios_casa
set mostrar_clementina = (lower(nome) = 'wellington');

-- Referência idempotente dos lançamentos do módulo no histórico da casa.
alter table public.historico_movimentacoes
    add column if not exists origem_ref text;
create unique index if not exists historico_origem_ref_uidx
    on public.historico_movimentacoes (origem_ref)
    where origem_ref is not null;

create table if not exists public.clementina_config (
    owner_id uuid primary key references public.usuarios_casa(id) on delete cascade,
    km_atual numeric(12,1),
    km_atualizado_em timestamptz,
    consumo_manual_km_l numeric(6,2) not null default 40,
    preco_litro numeric(8,3),
    capacidade_tanque_l numeric(6,2),
    proxima_troca_oleo_km numeric(12,1),
    proxima_troca_oleo_data date,
    limpeza_intervalo_dias integer not null default 15,
    ultima_limpeza date,
    proxima_limpeza date,
    criado_em timestamptz not null default now(),
    atualizado_em timestamptz not null default now(),
    constraint clementina_config_km_check check (km_atual is null or km_atual >= 0),
    constraint clementina_config_consumo_check check (consumo_manual_km_l > 0 and consumo_manual_km_l <= 120),
    constraint clementina_config_preco_check check (preco_litro is null or preco_litro > 0),
    constraint clementina_config_tanque_check check (capacidade_tanque_l is null or capacidade_tanque_l > 0),
    constraint clementina_config_limpeza_check check (limpeza_intervalo_dias between 1 and 365)
);

create table if not exists public.clementina_abastecimentos (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.usuarios_casa(id) on delete cascade,
    data date not null default current_date,
    valor numeric(10,2) not null,
    preco_litro numeric(8,3) not null,
    litros numeric(10,3) not null,
    km numeric(12,1),
    descricao text not null,
    historico_id text,
    client_request_id uuid not null,
    cancelado_em timestamptz,
    criado_em timestamptz not null default now(),
    constraint clementina_abastecimento_valor_check check (valor > 0),
    constraint clementina_abastecimento_preco_check check (preco_litro > 0),
    constraint clementina_abastecimento_litros_check check (litros > 0),
    constraint clementina_abastecimento_km_check check (km is null or km >= 0),
    constraint clementina_abastecimento_descricao_check check (length(btrim(descricao)) >= 3),
    unique (owner_id, client_request_id)
);

create table if not exists public.clementina_manutencoes (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.usuarios_casa(id) on delete cascade,
    data date not null default current_date,
    descricao text not null,
    valor numeric(10,2) not null,
    km numeric(12,1),
    proxima_km numeric(12,1),
    proxima_data date,
    historico_id text,
    client_request_id uuid not null,
    cancelado_em timestamptz,
    criado_em timestamptz not null default now(),
    constraint clementina_manutencao_valor_check check (valor > 0),
    constraint clementina_manutencao_km_check check (km is null or km >= 0),
    constraint clementina_manutencao_proxima_km_check check (proxima_km is null or proxima_km >= 0),
    constraint clementina_manutencao_descricao_check check (length(btrim(descricao)) >= 3),
    unique (owner_id, client_request_id)
);

create table if not exists public.clementina_problemas (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.usuarios_casa(id) on delete cascade,
    titulo text not null,
    detalhes text,
    status text not null default 'pendente',
    resolucao text,
    criado_em timestamptz not null default now(),
    resolvido_em timestamptz,
    atualizado_em timestamptz not null default now(),
    constraint clementina_problema_titulo_check check (length(btrim(titulo)) >= 3),
    constraint clementina_problema_status_check check (status in ('pendente', 'resolvido'))
);

create table if not exists public.clementina_limpezas (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.usuarios_casa(id) on delete cascade,
    data date not null default current_date,
    checklist jsonb not null default '{}'::jsonb,
    observacoes text,
    proxima_data date,
    criado_em timestamptz not null default now()
);

create table if not exists public.clementina_vistorias (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.usuarios_casa(id) on delete cascade,
    data date not null default current_date,
    km numeric(12,1),
    checklist jsonb not null default '{}'::jsonb,
    observacoes text,
    criado_em timestamptz not null default now(),
    constraint clementina_vistoria_km_check check (km is null or km >= 0)
);

create index if not exists clementina_abastecimentos_owner_data_idx
    on public.clementina_abastecimentos (owner_id, data desc, criado_em desc);
create index if not exists clementina_manutencoes_owner_data_idx
    on public.clementina_manutencoes (owner_id, data desc, criado_em desc);
create index if not exists clementina_problemas_owner_status_idx
    on public.clementina_problemas (owner_id, status, criado_em desc);
create index if not exists clementina_limpezas_owner_data_idx
    on public.clementina_limpezas (owner_id, data desc);
create index if not exists clementina_vistorias_owner_data_idx
    on public.clementina_vistorias (owner_id, data desc);

-- Quem pode abrir o módulo: só quem tem a preferência ligada.
-- SECURITY DEFINER evita recursão de policy e não expõe a tabela de usuários.
create or replace function public.clementina_pode_acessar(p_owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select exists (
        select 1
        from public.usuarios_casa u
        where u.id = p_owner
          and u.mostrar_clementina is true
    );
$$;
revoke all on function public.clementina_pode_acessar(uuid) from public, anon;
grant execute on function public.clementina_pode_acessar(uuid) to authenticated;

-- RLS: dono + preferência ligada. Sem policy para anon.
do $$
declare
    t text;
begin
    foreach t in array array[
        'clementina_config',
        'clementina_abastecimentos',
        'clementina_manutencoes',
        'clementina_problemas',
        'clementina_limpezas',
        'clementina_vistorias'
    ] loop
        execute format('alter table public.%I enable row level security', t);
        execute format('revoke all on public.%I from anon', t);
        execute format('grant select, insert, update, delete on public.%I to authenticated', t);
        execute format('drop policy if exists %I on public.%I', t || ' so dono', t);
        execute format(
            'create policy %I on public.%I for all to authenticated '
            || 'using (owner_id = auth.uid() and public.clementina_pode_acessar(auth.uid())) '
            || 'with check (owner_id = auth.uid() and public.clementina_pode_acessar(auth.uid()))',
            t || ' so dono', t
        );
    end loop;
end $$;

-- Config inicial só do Wellington: km em branco (ele cadastra depois),
-- consumo de referência do manual editável, preço do litro em branco.
insert into public.clementina_config (owner_id, km_atual, consumo_manual_km_l, preco_litro)
select id, null, 40, null
from public.usuarios_casa
where mostrar_clementina is true
on conflict (owner_id) do nothing;

-- Trava a caixinha e devolve id/saldo. Uso interno das RPCs.
create or replace function public.clementina_caixinha_lock()
returns table (box_id text, box_name text, box_balance numeric)
language plpgsql
security definer
set search_path = public
as $$
begin
    return query
    select c.id, c.name, c.balance
    from public.caixas_financeiras c
    where c.id = 'b_clementina' or lower(c.name) = 'clementina'
    order by (c.id = 'b_clementina') desc
    limit 1
    for update;
    if not found then
        raise exception 'Caixinha Clementina não encontrada';
    end if;
end $$;
revoke all on function public.clementina_caixinha_lock() from public, anon, authenticated;

create or replace function public.clementina_exigir_acesso()
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
    v_uid uuid := auth.uid();
begin
    if v_uid is null or not public.clementina_pode_acessar(v_uid) then
        raise exception 'Módulo da Clementina indisponível para esta conta';
    end if;
    return v_uid;
end $$;
revoke all on function public.clementina_exigir_acesso() from public, anon, authenticated;

-- Depósito manual pelo módulo: entra na caixinha + histórico, uma vez só.
create or replace function public.clementina_depositar(
    p_valor numeric,
    p_descricao text,
    p_client_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_uid uuid := public.clementina_exigir_acesso();
    v_box record;
    v_ref text := 'clementina:deposito:' || p_client_request_id::text;
    v_hist_id text;
    v_desc text := coalesce(nullif(btrim(p_descricao), ''), 'Depósito na Clementina');
begin
    if p_valor is null or p_valor <= 0 then
        raise exception 'Valor do depósito precisa ser maior que zero';
    end if;
    if p_client_request_id is null then
        raise exception 'Identificador da operação é obrigatório';
    end if;

    select * into v_box from public.clementina_caixinha_lock();

    select h.id into v_hist_id
    from public.historico_movimentacoes h
    where h.origem_ref = v_ref;
    if found then
        return jsonb_build_object('duplicado', true, 'saldo', v_box.box_balance, 'historico_id', v_hist_id);
    end if;

    v_hist_id := 'h_clem_' || replace(p_client_request_id::text, '-', '');
    update public.caixas_financeiras
    set balance = balance + round(p_valor, 2)
    where id = v_box.box_id
    returning balance into v_box.box_balance;

    insert into public.historico_movimentacoes
        (id, box_name, type, amount, description, timestamp, autor_id, origem_ref)
    values
        (v_hist_id, v_box.box_name, 'deposit', round(p_valor, 2), v_desc, now(), v_uid, v_ref);

    return jsonb_build_object('duplicado', false, 'saldo', v_box.box_balance, 'historico_id', v_hist_id);
end $$;

-- Abastecimento: litros = valor / preço cadastrado (snapshot no registro).
create or replace function public.clementina_registrar_abastecimento(
    p_data date,
    p_valor numeric,
    p_km numeric,
    p_descricao text,
    p_client_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_uid uuid := public.clementina_exigir_acesso();
    v_box record;
    v_cfg public.clementina_config%rowtype;
    v_existing public.clementina_abastecimentos%rowtype;
    v_litros numeric;
    v_desc text := coalesce(nullif(btrim(p_descricao), ''), 'Abastecimento da Clementina');
    v_hist_id text;
    v_id uuid;
begin
    if p_valor is null or p_valor <= 0 then
        raise exception 'Valor do abastecimento precisa ser maior que zero';
    end if;
    if p_client_request_id is null then
        raise exception 'Identificador da operação é obrigatório';
    end if;

    select * into v_box from public.clementina_caixinha_lock();

    select * into v_existing
    from public.clementina_abastecimentos
    where owner_id = v_uid and client_request_id = p_client_request_id;
    if found then
        return jsonb_build_object('duplicado', true, 'id', v_existing.id,
            'litros', v_existing.litros, 'saldo', v_box.box_balance);
    end if;

    select * into v_cfg from public.clementina_config where owner_id = v_uid;
    if not found or v_cfg.preco_litro is null or v_cfg.preco_litro <= 0 then
        raise exception 'Cadastre o preço do litro na caixa separada antes de abastecer';
    end if;
    if round(p_valor, 2) > v_box.box_balance then
        raise exception 'Saldo insuficiente na caixinha Clementina: disponível %', v_box.box_balance;
    end if;

    v_litros := round(round(p_valor, 2) / v_cfg.preco_litro, 3);
    v_hist_id := 'h_clem_' || replace(p_client_request_id::text, '-', '');

    insert into public.clementina_abastecimentos
        (owner_id, data, valor, preco_litro, litros, km, descricao, historico_id, client_request_id)
    values
        (v_uid, coalesce(p_data, current_date), round(p_valor, 2), v_cfg.preco_litro,
         v_litros, p_km, v_desc, v_hist_id, p_client_request_id)
    returning id into v_id;

    update public.caixas_financeiras
    set balance = balance - round(p_valor, 2)
    where id = v_box.box_id
    returning balance into v_box.box_balance;

    insert into public.historico_movimentacoes
        (id, box_name, type, amount, description, timestamp, autor_id, origem_ref)
    values
        (v_hist_id, v_box.box_name, 'withdraw', round(p_valor, 2), v_desc, now(), v_uid,
         'clementina:abastecimento:' || p_client_request_id::text);

    if p_km is not null then
        update public.clementina_config
        set km_atual = greatest(coalesce(km_atual, p_km), p_km),
            km_atualizado_em = now(), atualizado_em = now()
        where owner_id = v_uid;
    end if;

    return jsonb_build_object('duplicado', false, 'id', v_id, 'litros', v_litros,
        'preco_litro', v_cfg.preco_litro, 'saldo', v_box.box_balance);
end $$;

-- Manutenção: sai da caixinha com descrição, uma vez só.
create or replace function public.clementina_registrar_manutencao(
    p_data date,
    p_descricao text,
    p_valor numeric,
    p_km numeric,
    p_proxima_km numeric,
    p_proxima_data date,
    p_client_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_uid uuid := public.clementina_exigir_acesso();
    v_box record;
    v_existing public.clementina_manutencoes%rowtype;
    v_desc text := btrim(coalesce(p_descricao, ''));
    v_hist_id text;
    v_id uuid;
begin
    if length(v_desc) < 3 then
        raise exception 'Descreva a manutenção (pra onde foi o dinheiro)';
    end if;
    if p_valor is null or p_valor <= 0 then
        raise exception 'Valor da manutenção precisa ser maior que zero';
    end if;
    if p_client_request_id is null then
        raise exception 'Identificador da operação é obrigatório';
    end if;

    select * into v_box from public.clementina_caixinha_lock();

    select * into v_existing
    from public.clementina_manutencoes
    where owner_id = v_uid and client_request_id = p_client_request_id;
    if found then
        return jsonb_build_object('duplicado', true, 'id', v_existing.id, 'saldo', v_box.box_balance);
    end if;
    if round(p_valor, 2) > v_box.box_balance then
        raise exception 'Saldo insuficiente na caixinha Clementina: disponível %', v_box.box_balance;
    end if;

    v_hist_id := 'h_clem_' || replace(p_client_request_id::text, '-', '');
    insert into public.clementina_manutencoes
        (owner_id, data, descricao, valor, km, proxima_km, proxima_data, historico_id, client_request_id)
    values
        (v_uid, coalesce(p_data, current_date), v_desc, round(p_valor, 2), p_km,
         p_proxima_km, p_proxima_data, v_hist_id, p_client_request_id)
    returning id into v_id;

    update public.caixas_financeiras
    set balance = balance - round(p_valor, 2)
    where id = v_box.box_id
    returning balance into v_box.box_balance;

    insert into public.historico_movimentacoes
        (id, box_name, type, amount, description, timestamp, autor_id, origem_ref)
    values
        (v_hist_id, v_box.box_name, 'withdraw', round(p_valor, 2), v_desc, now(), v_uid,
         'clementina:manutencao:' || p_client_request_id::text);

    if p_km is not null then
        update public.clementina_config
        set km_atual = greatest(coalesce(km_atual, p_km), p_km),
            km_atualizado_em = now(), atualizado_em = now()
        where owner_id = v_uid;
    end if;

    return jsonb_build_object('duplicado', false, 'id', v_id, 'saldo', v_box.box_balance);
end $$;

-- Cancelar lançamento financeiro do módulo: estorna pra caixinha e deixa
-- o estorno no histórico (auditoria), sem apagar o registro original.
create or replace function public.clementina_cancelar_lancamento(
    p_tipo text,
    p_id uuid,
    p_client_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_uid uuid := public.clementina_exigir_acesso();
    v_box record;
    v_valor numeric;
    v_desc text;
    v_ref text;
    v_hist_id text;
begin
    if p_tipo not in ('abastecimento', 'manutencao') then
        raise exception 'Tipo de lançamento inválido';
    end if;
    if p_client_request_id is null then
        raise exception 'Identificador da operação é obrigatório';
    end if;

    select * into v_box from public.clementina_caixinha_lock();
    v_ref := 'clementina:estorno:' || p_tipo || ':' || p_id::text;

    if exists (select 1 from public.historico_movimentacoes where origem_ref = v_ref) then
        return jsonb_build_object('duplicado', true, 'saldo', v_box.box_balance);
    end if;

    if p_tipo = 'abastecimento' then
        select valor, descricao into v_valor, v_desc
        from public.clementina_abastecimentos
        where id = p_id and owner_id = v_uid and cancelado_em is null
        for update;
        if not found then raise exception 'Abastecimento não encontrado ou já cancelado'; end if;
        update public.clementina_abastecimentos set cancelado_em = now() where id = p_id;
    else
        select valor, descricao into v_valor, v_desc
        from public.clementina_manutencoes
        where id = p_id and owner_id = v_uid and cancelado_em is null
        for update;
        if not found then raise exception 'Manutenção não encontrada ou já cancelada'; end if;
        update public.clementina_manutencoes set cancelado_em = now() where id = p_id;
    end if;

    v_hist_id := 'h_clem_est_' || replace(p_client_request_id::text, '-', '');
    update public.caixas_financeiras
    set balance = balance + v_valor
    where id = v_box.box_id
    returning balance into v_box.box_balance;

    insert into public.historico_movimentacoes
        (id, box_name, type, amount, description, timestamp, autor_id, origem_ref)
    values
        (v_hist_id, v_box.box_name, 'deposit', v_valor,
         'Estorno Clementina: ' || v_desc, now(), v_uid, v_ref);

    return jsonb_build_object('duplicado', false, 'saldo', v_box.box_balance);
end $$;

revoke all on function public.clementina_depositar(numeric, text, uuid) from public, anon;
revoke all on function public.clementina_registrar_abastecimento(date, numeric, numeric, text, uuid) from public, anon;
revoke all on function public.clementina_registrar_manutencao(date, text, numeric, numeric, numeric, date, uuid) from public, anon;
revoke all on function public.clementina_cancelar_lancamento(text, uuid, uuid) from public, anon;
grant execute on function public.clementina_depositar(numeric, text, uuid) to authenticated;
grant execute on function public.clementina_registrar_abastecimento(date, numeric, numeric, text, uuid) to authenticated;
grant execute on function public.clementina_registrar_manutencao(date, text, numeric, numeric, numeric, date, uuid) to authenticated;
grant execute on function public.clementina_cancelar_lancamento(text, uuid, uuid) to authenticated;
