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
    ('2026-12-22', 'noite', '🍰🐈 “A vida é curta: coma o bolo, tire a soneca e, se perguntarem, culpe o gato.” 😂✨'),
    ('2026-12-23', 'manha', '🌞☕ “Acordar cedo é maravilhoso… principalmente pra quem é o sol. Eu prefiro café e cinco minutinhos.” 😂'),
    ('2026-12-23', 'noite', '🌙😴 “Meu maior talento é transformar ‘só cinco minutinhos’ em duas horas de sono profundo.” 😂✨')
on conflict (data, periodo) do update
    set texto = excluded.texto, atualizado_em = now();
