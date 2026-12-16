-- Histórico: referências nulas nas aulas já registradas pela Trilha.
begin;
alter table public.aulas_ao_vivo
  add column if not exists curso_id text,
  add column if not exists curso_aula_id text;
alter table public.aulas_ao_vivo
  drop constraint if exists aulas_ao_vivo_referencia_curso;
alter table public.aulas_ao_vivo
  add constraint aulas_ao_vivo_referencia_curso check (
    (curso_id is null and curso_aula_id is null)
    or (curso_id is not null and curso_aula_id is not null
        and curso_id ~ '^([a-z]+_aula|aula)$'
        and curso_aula_id ~ ('^' || curso_id || '_[0-9]{1,3}$'))
  );
commit;
