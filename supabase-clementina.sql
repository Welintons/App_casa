-- Caixinha Clementina (moto do Wellington), autorizada em 23/12/2026.
-- Sem porcentagem (pct 0 = fora do aporte global/direcionado no app),
-- sem meta, saldo zero, depósito/retirada manual. Visível pros dois.
insert into public.caixas_financeiras (id, name, pct, balance, target, is_reserve, icon, color)
select 'b_clementina', 'Clementina', 0, 0, null, false, 'fa-motorcycle', '#ea580c'
where not exists (
  select 1 from public.caixas_financeiras where lower(name) = 'clementina'
);
