-- Lead que veio de um grupo do Facebook (06/dez/2026): nova origem 'facebook'.
-- Rodar DEPOIS da 202612030001_crm_vendas.sql. Só troca a regra da coluna origem.
alter table public.crm_contatos drop constraint if exists crm_contatos_origem_check;
alter table public.crm_contatos add constraint crm_contatos_origem_check
  check (origem in ('site', 'whatsapp', 'indicacao', 'instagram', 'facebook', 'manual'));
