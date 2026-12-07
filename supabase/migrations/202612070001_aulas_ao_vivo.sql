-- Aulas ao vivo (07/dez/2026): o professor lança no admin a aula que deu.
--
-- Cada linha é uma aula: o aluno, o dia, a hora, a lição da Trilha Diária, as
-- notas de 1 a 5 (speaking, listening, vocabulario, pronuncia, estrutura), as
-- dificuldades e o que melhorar. Ao lançar, a API marca a lição como feita no
-- progresso do aluno (user_state). O aluno vê as próprias aulas pela rota
-- GET /api/aulas, nunca direto no banco.
--
-- - só o servidor lê e grava (chave secreta via sb()): RLS ligada, sem policy e
--   sem grant para anon ou authenticated;
-- - tamanhos e valores limitados no próprio banco, além da API.
--
-- Pode rodar de novo sem efeito.

begin;

create table if not exists public.aulas_ao_vivo (
  id            uuid primary key default gen_random_uuid(),
  aluno_id      text not null references public.accounts(id) on delete cascade,
  data          date not null,
  hora          time not null,
  licao_lang    text not null default 'en' check (licao_lang in ('en', 'fr', 'tr', 'es', 'it')),
  licao_id      integer not null check (licao_id between 1 and 9999),
  licao_titulo  text check (licao_titulo is null or length(licao_titulo) <= 120),
  notas         jsonb not null default '{}'::jsonb check (jsonb_typeof(notas) = 'object'),
  dificuldades  text check (dificuldades is null or length(dificuldades) <= 1000),
  melhorar      text check (melhorar is null or length(melhorar) <= 1000),
  criado_em     timestamptz not null default now()
);
create index if not exists aulas_ao_vivo_aluno_idx on public.aulas_ao_vivo (aluno_id, data desc);
create index if not exists aulas_ao_vivo_data_idx on public.aulas_ao_vivo (data desc);

alter table public.aulas_ao_vivo enable row level security;
revoke all on public.aulas_ao_vivo from anon, authenticated;

commit;
