-- =========================================================
-- MANTER O PROJETO ATIVO
-- O plano gratuito do Supabase pausa projetos sem uso por
-- alguns dias. O GitHub Actions (.github/workflows/manter-supabase-ativo.yml)
-- chama esta função a cada 2 dias para gerar atividade no banco.
-- Ela não lê nem altera nenhum dado: só devolve a hora atual.
-- =========================================================

create or replace function public.manter_ativo()
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select now();
$$;

revoke all on function public.manter_ativo() from public;
grant execute on function public.manter_ativo() to anon, authenticated;

notify pgrst, 'reload schema';
