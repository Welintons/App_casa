-- Pé-de-Meia: trava de retirada sem descrição (pedido do Wellington, 22/12/2026)
-- "Retiradas sem dizer pra onde foi" não salvam — vale pros dois.
--
-- APLICAR SÓ QUANDO A teste-hard FOR PRA MAIN: o app da main ainda não
-- bloqueia na tela, então aplicar antes faria a retirada mudar o saldo
-- e falhar ao gravar o histórico. Com o app novo, a tela bloqueia antes
-- e esta constraint vira a segunda trava, direto no banco.
--
-- NOT VALID: as movimentações antigas sem descrição ficam como estão;
-- a regra vale para toda linha nova (e para update de linha antiga).

alter table public.historico_movimentacoes
  add constraint historico_retirada_com_descricao
  check (type <> 'withdraw' or length(btrim(coalesce(description, ''))) >= 3)
  not valid;
