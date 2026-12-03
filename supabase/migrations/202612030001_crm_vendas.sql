-- Vendas no admin (03/dez/2026): leads, funil e agenda.
--
-- O admin novo ganha Leads, a ficha do lead, o Funil (kanban) e a Agenda de
-- reuniões e aulas experimentais. Antes disso, o CRM era uma lista JSON única
-- (user_state.__admin_leads), sem histórico nem reuniões; a rota
-- /api/admin/crm/importar copia aquela lista para cá uma vez (legado_id).
--
-- - só o servidor lê e grava (chave secreta via sb()): RLS ligada, sem policy e
--   sem grant para anon ou authenticated;
-- - tamanhos e valores limitados no próprio banco, além da API.
--
-- Pode rodar de novo sem efeito.

begin;

-- O lead já é o negócio: um por pessoa ou empresa.
create table if not exists public.crm_contatos (
  id             uuid primary key default gen_random_uuid(),
  tipo           text not null default 'aluno' check (tipo in ('aluno', 'empresa')),
  nome           text not null check (length(nome) between 1 and 100),
  empresa        text not null default '' check (length(empresa) <= 100),
  whatsapp       text not null default '' check (length(whatsapp) <= 30),
  email          text not null default '' check (length(email) <= 120),
  cidade         text not null default '' check (length(cidade) <= 80),
  origem         text not null default 'manual' check (origem in ('site', 'whatsapp', 'indicacao', 'instagram', 'manual')),
  indicado_por   text not null default '' check (length(indicado_por) <= 100),
  objetivo       text not null default '' check (length(objetivo) <= 300),
  interesses     text not null default '' check (length(interesses) <= 300),
  notas          text not null default '' check (length(notas) <= 2000),
  etapa          text not null default 'novo' check (etapa in ('novo', 'conversa', 'marcado', 'proposta', 'ganho', 'perdido')),
  valor          numeric(10,2) not null default 0 check (valor >= 0 and valor <= 100000),
  motivo_perda   text not null default '' check (length(motivo_perda) <= 200),
  fechado_em     timestamptz,
  ultimo_contato timestamptz,
  legado_id      text unique check (legado_id is null or legado_id ~ '^lead_[A-Za-z0-9_-]{1,40}$'),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
create index if not exists crm_contatos_etapa_idx on public.crm_contatos (etapa);

-- A linha do tempo de cada lead.
create table if not exists public.crm_atividades (
  id          uuid primary key default gen_random_uuid(),
  contato_id  uuid not null references public.crm_contatos (id) on delete cascade,
  tipo        text not null default 'nota' check (tipo in ('nota', 'whatsapp', 'ligacao', 'email', 'reuniao', 'etapa', 'formulario', 'sistema')),
  texto       text not null check (length(texto) between 1 and 2000),
  direcao     text not null default 'saida' check (direcao in ('entrada', 'saida')),
  em          timestamptz not null default now()
);
create index if not exists crm_atividades_contato_idx on public.crm_atividades (contato_id, em desc);

-- Reuniões, aulas experimentais e ligações marcadas.
create table if not exists public.crm_reunioes (
  id           uuid primary key default gen_random_uuid(),
  contato_id   uuid not null references public.crm_contatos (id) on delete cascade,
  titulo       text not null check (length(titulo) between 1 and 120),
  tipo         text not null default 'experimental' check (tipo in ('reuniao', 'experimental', 'ligacao')),
  inicio       timestamptz not null,
  duracao_min  integer not null default 60 check (duracao_min between 5 and 480),
  local        text not null default '' check (length(local) <= 300),
  notas        text not null default '' check (length(notas) <= 1000),
  status       text not null default 'marcada' check (status in ('marcada', 'feita', 'faltou', 'cancelada')),
  criado_em    timestamptz not null default now()
);
create index if not exists crm_reunioes_inicio_idx on public.crm_reunioes (inicio);

-- Tarefas e follow-ups (D+2, D+5, D+10 quando o lead entra em conversa).
create table if not exists public.crm_tarefas (
  id          uuid primary key default gen_random_uuid(),
  contato_id  uuid references public.crm_contatos (id) on delete cascade,
  titulo      text not null check (length(titulo) between 1 and 200),
  vence       date not null,
  feita       boolean not null default false,
  feita_em    timestamptz,
  origem      text not null default 'manual' check (origem in ('manual', 'followup')),
  criado_em   timestamptz not null default now()
);
create index if not exists crm_tarefas_vence_idx on public.crm_tarefas (feita, vence);

alter table public.crm_contatos enable row level security;
alter table public.crm_atividades enable row level security;
alter table public.crm_reunioes enable row level security;
alter table public.crm_tarefas enable row level security;

revoke all on public.crm_contatos from anon, authenticated;
revoke all on public.crm_atividades from anon, authenticated;
revoke all on public.crm_reunioes from anon, authenticated;
revoke all on public.crm_tarefas from anon, authenticated;

commit;
