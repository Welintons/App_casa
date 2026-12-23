-- Pé-de-Meia: Pedidos & Urgências e Dívidas Pendentes só pro Wellington (22/12/2026)
-- Mila não vê as abas, o badge nem os avisos; dados intactos.
-- Aditivo e idempotente.

alter table public.usuarios_casa
    add column if not exists mostrar_pedidos_dividas boolean not null default true;

update public.usuarios_casa
set mostrar_pedidos_dividas = false, atualizado_em = now()
where email ilike 'mila%';

update public.usuarios_casa
set mostrar_pedidos_dividas = true, atualizado_em = now()
where email ilike 'wel%';
