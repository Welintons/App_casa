-- Pé-de-Meia: frase da Luna só pra quem quer ver (22/12/2026)
-- Mila não gostou da frase: some só da conta dela, Wellington continua vendo.
-- Aditivo e idempotente. Não altera saldos nem histórico.

alter table public.usuarios_casa
    add column if not exists mostrar_frase boolean not null default true;

-- Preferência inicial da casa: Wellington vê, Mila não vê.
update public.usuarios_casa
set mostrar_frase = false, atualizado_em = now()
where email ilike 'mila%';

update public.usuarios_casa
set mostrar_frase = true, atualizado_em = now()
where email ilike 'wel%';
