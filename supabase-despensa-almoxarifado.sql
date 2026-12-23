-- Despensa almoxarifado (22/12/2026): prateleiras + quem/quando atualizou.
-- Idempotente. Não toca saldos nem histórico financeiro.

alter table public.despensa_mantimentos
  add column if not exists updated_at timestamptz,
  add column if not exists updated_by text;

-- Classifica os itens existentes nas prateleiras (só onde ainda não há categoria)
update public.despensa_mantimentos set category = case
  when name in ('Carne','Feijão','Café','Açúca','Açúcar','Leite','Manteiga','Macarrão','Sazon','Bolacha cremcrack','Arroz','Sardinha','Extrato de tomate','Cuzcuz','Cuscuz','Sal','Ovos') then 'alimentos'
  when name in ('Detergente','Sabão em pó','Amaciante','Esponja prato','Água sanitária','Desinfetante','Sabão líquido') then 'limpeza'
  when name in ('Sabonete','Shampoo','Condicionado','Condicionador','Papel higiênico','Pasta de dente') then 'higiene'
  when name in ('Mucilon','Fralda','Lenço umedecido','Pomada de assadura') then 'dante'
  when name in ('Ração cuscuz') then 'cuscuz'
  else 'outros'
end
where category is null or category = '';

-- Correções de nome aprovadas
update public.despensa_mantimentos set name = 'Açúcar' where name = 'Açúca';
update public.despensa_mantimentos set name = 'Condicionador' where name = 'Condicionado';
update public.despensa_mantimentos set name = 'Cuscuz' where name = 'Cuzcuz';

-- Itens antigos: última atualização conhecida é a criação (sem inventar data)
update public.despensa_mantimentos
set updated_at = created_at
where updated_at is null;

-- Prateleiras válidas
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'despensa_category_check'
      and conrelid = 'public.despensa_mantimentos'::regclass
  ) then
    alter table public.despensa_mantimentos
      add constraint despensa_category_check
      check (category is null or category in ('alimentos','limpeza','higiene','dante','cuscuz','outros'));
  end if;
end $$;

-- Carimbo automático de quem/quando a cada mexida
create or replace function public.despensa_touch()
returns trigger
language plpgsql
as $$
declare
  v_email text;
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
  if new.category is null or new.category = '' then
    new.category := 'outros';
  end if;
  return new;
end;
$$;

drop trigger if exists despensa_touch_trigger on public.despensa_mantimentos;
create trigger despensa_touch_trigger
  before insert or update on public.despensa_mantimentos
  for each row execute function public.despensa_touch();
