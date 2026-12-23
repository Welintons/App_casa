-- Pé-de-Meia: frase boba da Luna na saudação (uma de manhã, uma à noite)
-- Aditivo e idempotente. A Luna gera e grava as frases; a casa só lê.

create table if not exists public.frases_luna (
    id bigint generated always as identity primary key,
    data date not null,
    periodo text not null check (periodo in ('manha', 'noite')),
    texto text not null check (char_length(texto) between 3 and 280),
    criado_em timestamptz not null default now(),
    atualizado_em timestamptz not null default now(),
    unique (data, periodo)
);

alter table public.frases_luna enable row level security;

revoke all on public.frases_luna from anon;
revoke insert, update, delete on public.frases_luna from authenticated;
grant select on public.frases_luna to authenticated;

drop policy if exists "frases_luna casa le" on public.frases_luna;
create policy "frases_luna casa le"
    on public.frases_luna for select to authenticated
    using (exists (
        select 1 from public.usuarios_casa u where u.id = auth.uid()
    ));

-- Exemplos aprovados: noite de hoje + manhã e noite de amanhã.
insert into public.frases_luna (data, periodo, texto) values
    ('2026-12-22', 'noite', '💸✨ “Se dinheiro não traz felicidade, me manda o seu que eu testo por você.” 😂💙'),
    ('2026-12-23', 'manha', '☕💸 “Acordei rica de sono e pobre de paciência pra boleto. Café primeiro, aporte depois!” 😂🌞'),
    ('2026-12-23', 'noite', '🍕💸 “Meu plano de aposentadoria é ganhar na loteria. Enquanto isso, aporto R$10 e finjo que tá tudo sob controle.” 😂🌙')
on conflict (data, periodo) do update
    set texto = excluded.texto, atualizado_em = now();
