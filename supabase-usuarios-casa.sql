-- Pé-de-Meia: usuários da casa (saudação + quem fez o quê)
-- Aditivo e idempotente. Não altera saldos nem apaga histórico.

create table if not exists public.usuarios_casa (
    id uuid primary key references auth.users(id) on delete cascade,
    email text not null unique,
    nome text not null,
    apelido text,
    criado_em timestamptz not null default now(),
    atualizado_em timestamptz not null default now()
);

alter table public.usuarios_casa enable row level security;

revoke all on public.usuarios_casa from anon;
grant select, insert, update on public.usuarios_casa to authenticated;

drop policy if exists "usuarios_casa le o proprio" on public.usuarios_casa;
create policy "usuarios_casa le o proprio"
    on public.usuarios_casa for select to authenticated
    using (id = auth.uid());

drop policy if exists "usuarios_casa cadastra o proprio" on public.usuarios_casa;
create policy "usuarios_casa cadastra o proprio"
    on public.usuarios_casa for insert to authenticated
    with check (id = auth.uid() and email = (auth.jwt() ->> 'email'));

drop policy if exists "usuarios_casa edita o proprio" on public.usuarios_casa;
create policy "usuarios_casa edita o proprio"
    on public.usuarios_casa for update to authenticated
    using (id = auth.uid())
    with check (id = auth.uid() and email = (auth.jwt() ->> 'email'));

-- Os dois da casa leem só nomes (sem e-mail) pra exibir quem fez.
create or replace view public.usuarios_casa_nomes as
    select id, nome, apelido from public.usuarios_casa;
revoke all on public.usuarios_casa_nomes from anon;
grant select on public.usuarios_casa_nomes to authenticated;

-- Cadastro inicial a partir dos logins existentes (Wellington e Mila).
insert into public.usuarios_casa (id, email, nome, apelido)
select id, email,
       case when email ilike 'mila%' then 'Mila Karen' else 'Wellington' end,
       case when email ilike 'mila%' then 'Mila' else 'Wellington' end
from auth.users
where email ilike 'mila%' or email ilike 'wel%'
on conflict (id) do update
    set email = excluded.email, nome = excluded.nome,
        apelido = excluded.apelido, atualizado_em = now();

-- Vínculo de quem fez: histórico e despensa.
alter table public.historico_movimentacoes
    add column if not exists autor_id uuid references public.usuarios_casa(id);
alter table public.despensa_mantimentos
    add column if not exists updated_by_id uuid references public.usuarios_casa(id);

update public.historico_movimentacoes h
set autor_id = u.id
from public.usuarios_casa u
where h.autor_id is null and lower(h.autor) = lower(u.email);

update public.despensa_mantimentos d
set updated_by_id = u.id
from public.usuarios_casa u
where d.updated_by_id is null and lower(d.updated_by) = lower(u.email);

create or replace function public.historico_autor()
returns trigger language plpgsql as $$
begin
    if auth.uid() is not null then
        new.autor_id := auth.uid();
        if new.autor is null or new.autor = '' then
            new.autor := auth.jwt() ->> 'email';
        end if;
    end if;
    return new;
end $$;

drop trigger if exists historico_autor_trigger on public.historico_movimentacoes;
create trigger historico_autor_trigger
    before insert on public.historico_movimentacoes
    for each row execute function public.historico_autor();

create or replace function public.despensa_touch()
returns trigger language plpgsql as $$
declare v_email text;
begin
    new.updated_at := now();
    begin
        v_email := nullif(auth.jwt() ->> 'email', '');
    exception when others then
        v_email := null;
    end;
    if v_email is not null then
        new.updated_by := v_email;
    end if;
    if auth.uid() is not null then
        new.updated_by_id := auth.uid();
    end if;
    if new.category is null or new.category = '' then
        new.category := 'outros';
    end if;
    return new;
end $$;
