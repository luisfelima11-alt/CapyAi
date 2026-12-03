-- Seção Plano do admin (02/dez/2026): o plano de vendas do Luis.
--
-- O admin novo ganha uma seção Plano: hub, mapa mental, calendário, indicação,
-- orgânico, anúncio, scripts, branding e pedagógico. Estas tabelas guardam o que
-- o Luis edita ali. Até elas existirem, o admin mostra o rascunho que está no código
-- (api/index.js, PLANO_PADRAO) e avisa que salvar depende desta migração.
--
-- - só o servidor lê e grava (chave secreta via sb()): RLS ligada, sem policy e sem
--   grant para anon ou authenticated, então aluno logado não vê nada daqui;
-- - tamanhos limitados no próprio banco, além da API.
--
-- Pode rodar de novo sem efeito.

begin;

-- Uma linha por página do plano (orgânico, anúncio, scripts, branding, pedagógico,
-- indicação, mapa…). `blocos` é o conteúdo editável, em JSON.
create table if not exists public.plano_paginas (
  slug          text primary key check (slug ~ '^[a-z0-9-]{1,40}$'),
  titulo        text not null default '' check (length(titulo) <= 120),
  blocos        jsonb not null default '[]'::jsonb check (pg_column_size(blocos) <= 200000),
  atualizado_em timestamptz not null default now()
);

-- O calendário: o que fazer em cada dia, em qual perfil e canal.
create table if not exists public.plano_calendario (
  id            uuid primary key default gen_random_uuid(),
  data          date not null,
  perfil        text not null default 'capy' check (perfil in ('pessoal', 'capy', 'vendas')),
  canal         text not null default '' check (length(canal) <= 40),
  acao          text not null check (length(acao) between 1 and 300),
  script_slug   text check (script_slug is null or script_slug ~ '^[a-z0-9-]{1,40}$'),
  feito         boolean not null default false,
  criado_em     timestamptz not null default now()
);
create index if not exists plano_calendario_data_idx on public.plano_calendario (data);

-- A lista de amigos para pedir indicação e repost.
create table if not exists public.plano_indicacoes (
  id            uuid primary key default gen_random_uuid(),
  amigo         text not null check (length(amigo) between 1 and 80),
  contato       text not null default '' check (length(contato) <= 80),
  status        text not null default 'a_pedir' check (status in ('a_pedir', 'pedi', 'respondeu', 'repostou', 'indicou')),
  notas         text not null default '' check (length(notas) <= 500),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

alter table public.plano_paginas enable row level security;
alter table public.plano_calendario enable row level security;
alter table public.plano_indicacoes enable row level security;

revoke all on public.plano_paginas from anon, authenticated;
revoke all on public.plano_calendario from anon, authenticated;
revoke all on public.plano_indicacoes from anon, authenticated;

commit;
