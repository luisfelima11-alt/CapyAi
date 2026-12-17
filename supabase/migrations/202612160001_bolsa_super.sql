-- Rodar antes do código. A bolsa não altera plan, o vencimento pago ou o faturamento.
begin;
alter table public.user_profiles add column if not exists bolsa_ate timestamptz;
revoke update (bolsa_ate), insert (bolsa_ate) on public.user_profiles from anon, authenticated;

create table if not exists public.bolsas_super (
  conta text primary key references public.accounts(id) on delete cascade,
  inicio timestamptz not null default now(),
  fim timestamptz not null,
  acertos smallint not null check (acertos between 0 and 10),
  objetivo text not null check (objetivo in ('viagem','trabalho','conversa','estudos')),
  particular boolean not null,
  autorizado boolean not null,
  origem text not null check (length(origem) <= 40),
  campanha text not null check (length(campanha) <= 40),
  contato uuid references public.crm_contatos(id) on delete set null,
  compra_em timestamptz,
  check (fim = inicio + interval '720 hours')
);
alter table public.bolsas_super enable row level security;
revoke all on public.bolsas_super from public, anon, authenticated;
grant select,insert,update on public.bolsas_super to service_role;
create index if not exists bolsas_super_inicio on public.bolsas_super(inicio desc);

create or replace function public.ativar_bolsa_super(
 p_conta text, p_acertos integer, p_objetivo text, p_particular boolean,
 p_autorizado boolean, p_whatsapp text, p_origem text, p_campanha text
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
 a public.accounts%rowtype;
 perfil public.user_profiles%rowtype;
 anterior public.bolsas_super%rowtype;
 validade timestamptz := now() + interval '720 hours';
 lead_id uuid;
begin
 -- Serializa dois envios, inclusive quando ainda não há perfil.
 select * into strict a from public.accounts where id = p_conta for update;
 select * into anterior from public.bolsas_super where conta = p_conta;
 if found then
   return jsonb_build_object('estado','utilizada','fim',anterior.fim);
 end if;
 insert into public.user_profiles(id) values (p_conta) on conflict (id) do nothing;
 select * into strict perfil from public.user_profiles where id = p_conta for update;
 if coalesce(perfil.plan,'free') <> 'free' and
    (perfil.plan_expires_at is null or perfil.plan_expires_at > now()) then
   return jsonb_build_object('estado','assinante');
 end if;
 if p_autorizado then
   select id into lead_id from public.crm_contatos
    where lower(email) = lower(a.email) and email <> '' order by criado_em desc limit 1;
   if lead_id is null then
     insert into public.crm_contatos(nome,email,whatsapp,objetivo,origem,interesses)
       values (left(coalesce(nullif(a.name,''),'Aluno CAP'),100),left(a.email,120),p_whatsapp,
         p_objetivo,case when p_origem in ('instagram','ig') then 'instagram' else 'site' end,
         case when p_particular then 'Bolsa Super e aula particular' else 'Bolsa Super' end)
       returning id into lead_id;
   end if;
   insert into public.crm_atividades(contato_id,tipo,direcao,texto)
     values (lead_id,'formulario','entrada','Bolsa Super • 30 dias • ' || p_objetivo ||
       case when p_particular then ' • interesse em aula particular' else '' end ||
       ' • autorizou contato sobre cursos' ||
       case when p_whatsapp <> '' then ' • WhatsApp informado ' || p_whatsapp else ' por e-mail' end);
 end if;
 insert into public.bolsas_super(conta,fim,acertos,objetivo,particular,autorizado,origem,campanha,contato)
 values(p_conta,validade,p_acertos,p_objetivo,p_particular,p_autorizado,p_origem,p_campanha,lead_id);
 update public.user_profiles set bolsa_ate=validade where id=p_conta;
 return jsonb_build_object('estado','ativada','fim',validade);
end $$;
revoke all on function public.ativar_bolsa_super(text,integer,text,boolean,boolean,text,text,text) from public,anon,authenticated;
grant execute on function public.ativar_bolsa_super(text,integer,text,boolean,boolean,text,text,text) to service_role;

-- A primeira transição para assinatura Kiwify após a ativação. Não mede causalidade.
create or replace function public.bolsa_registrar_compra() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
 if new.plan in ('pro','super') and new.kiwify_subscription_id is not null
    and (new.plan_expires_at is null or new.plan_expires_at > now())
    and (old.kiwify_subscription_id is distinct from new.kiwify_subscription_id
         or old.plan_expires_at is distinct from new.plan_expires_at) then
   update public.bolsas_super set compra_em=now() where conta=new.id and compra_em is null;
 end if;
 return new;
end $$;
revoke all on function public.bolsa_registrar_compra() from public,anon,authenticated;
drop trigger if exists bolsa_compra on public.user_profiles;
create trigger bolsa_compra after update of kiwify_subscription_id on public.user_profiles
 for each row when (new.bolsa_ate is not null) execute function public.bolsa_registrar_compra();
commit;
