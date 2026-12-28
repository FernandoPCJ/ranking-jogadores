-- =========================================================
-- PRÊMIOS POR POSIÇÃO
-- Ranking de Jogadores
--
-- - Cada estatística de racha passa a ter "jogos" (partidas
--   que o jogador disputou no dia) e "gols_sofridos" (gols
--   que o time dele levou nessas partidas).
-- - registrar_racha (mesma assinatura) grava os dois campos.
-- - obter_premios devolve os totais por jogador num período,
--   com a posição do card, para a página de Prêmios.
-- - O admin do racha pode corrigir a posição do card.
-- =========================================================

begin;


-- =========================================================
-- 1. NOVOS CAMPOS NAS ESTATÍSTICAS DO RACHA
-- =========================================================

alter table public.estatisticas_partida
  add column if not exists jogos integer not null default 0,
  add column if not exists gols_sofridos integer not null default 0;

alter table public.estatisticas_partida
  drop constraint if exists estatisticas_partida_jogos_check,
  drop constraint if exists estatisticas_partida_gols_sofridos_check;

alter table public.estatisticas_partida
  add constraint estatisticas_partida_jogos_check
    check (jogos >= 0),
  add constraint estatisticas_partida_gols_sofridos_check
    check (gols_sofridos >= 0);


-- =========================================================
-- 2. REGISTRAR RACHA (agora com jogos e gols sofridos)
-- =========================================================

create or replace function public.registrar_racha(
  p_racha_id     bigint,
  p_data         date,
  p_tipo         text,
  p_estatisticas jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_partida_id bigint;
  v_item jsonb;
  v_jogador_id bigint;
  v_gols integer;
  v_assistencias integer;
  v_vitorias integer;
  v_jogos integer;
  v_gols_sofridos integer;
  v_quantidade integer := 0;
begin
  perform public.exigir_admin_racha(p_racha_id);

  if p_data is null then
    raise exception 'Informe a data do racha.';
  end if;

  if p_tipo not in (
    'domingo', 'segunda', 'terca', 'quarta',
    'quinta', 'sexta', 'sabado', 'extra'
  ) then
    raise exception 'Tipo de racha inválido.';
  end if;

  if p_estatisticas is null
     or jsonb_typeof(p_estatisticas) <> 'array'
     or jsonb_array_length(p_estatisticas) = 0
  then
    raise exception 'Informe pelo menos um jogador com estatísticas.';
  end if;

  insert into public.partidas (data, tipo, criado_por, racha_id)
  values (p_data, p_tipo, auth.uid(), p_racha_id)
  returning id into v_partida_id;

  for v_item in
    select value from jsonb_array_elements(p_estatisticas)
  loop
    begin
      v_jogador_id := (v_item ->> 'jogador_id')::bigint;
      v_gols := greatest(coalesce((v_item ->> 'gols')::integer, 0), 0);
      v_assistencias := greatest(coalesce((v_item ->> 'assistencias')::integer, 0), 0);
      v_vitorias := greatest(coalesce((v_item ->> 'vitorias')::integer, 0), 0);
      v_jogos := greatest(coalesce((v_item ->> 'jogos')::integer, 0), 0);
      v_gols_sofridos := greatest(coalesce((v_item ->> 'gols_sofridos')::integer, 0), 0);
    exception
      when others then
        raise exception 'Existem estatísticas inválidas no lançamento.';
    end;

    if not exists (
      select 1
      from public.jogadores
      where id = v_jogador_id
        and ativo = true
        and racha_id = p_racha_id
    ) then
      raise exception
        'Jogador % não existe, está inativo ou é de outro racha.',
        v_jogador_id;
    end if;

    if v_jogos > 0 and v_vitorias > v_jogos then
      raise exception
        'Um jogador tem mais vitórias (%) do que jogos (%).',
        v_vitorias, v_jogos;
    end if;

    -- Quem jogou entra mesmo sem gols (importa para a defesa).
    if v_gols = 0
       and v_assistencias = 0
       and v_vitorias = 0
       and v_jogos = 0
       and v_gols_sofridos = 0
    then
      continue;
    end if;

    insert into public.estatisticas_partida (
      partida_id, jogador_id, gols, assistencias, vitorias,
      jogos, gols_sofridos
    )
    values (
      v_partida_id, v_jogador_id, v_gols, v_assistencias, v_vitorias,
      v_jogos, v_gols_sofridos
    );

    update public.jogadores
    set
      gols = coalesce(gols, 0) + v_gols,
      assistencias = coalesce(assistencias, 0) + v_assistencias,
      vitorias = coalesce(vitorias, 0) + v_vitorias
    where id = v_jogador_id;

    v_quantidade := v_quantidade + 1;
  end loop;

  if v_quantidade = 0 then
    raise exception 'Nenhuma estatística diferente de zero foi informada.';
  end if;

  return jsonb_build_object(
    'partida_id', v_partida_id,
    'data', p_data,
    'tipo', p_tipo,
    'jogadores_registrados', v_quantidade
  );
end;
$$;


-- =========================================================
-- 3. POSIÇÕES DOS JOGADORES DO RACHA
-- =========================================================

create or replace function public.listar_posicoes_racha(
  p_racha_id bigint
)
returns table (
  jogador_id bigint,
  posicao    text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_membro_racha(p_racha_id);

  return query
  select j.id, c.posicao
  from public.jogadores j
  left join public.cards_jogadores c
    on c.jogador_id = j.id
  where j.racha_id = p_racha_id;
end;
$$;

revoke all on function public.listar_posicoes_racha(bigint) from public, anon;
grant execute on function public.listar_posicoes_racha(bigint) to authenticated;


create or replace function public.definir_posicao_jogador(
  p_jogador_id bigint,
  p_posicao    text
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_racha_id bigint;
begin
  select racha_id
  into v_racha_id
  from public.jogadores
  where id = p_jogador_id;

  if v_racha_id is null then
    raise exception 'Jogador não encontrado.';
  end if;

  perform public.exigir_admin_racha(v_racha_id);

  if p_posicao is not null and p_posicao not in (
    'GOL', 'ZAG', 'LE', 'LD', 'VOL', 'MC', 'MEI', 'PE', 'PD', 'ATA'
  ) then
    raise exception 'Posição inválida.';
  end if;

  -- Jogadores antigos podem não ter card ainda.
  insert into public.cards_jogadores (jogador_id)
  values (p_jogador_id)
  on conflict (jogador_id) do nothing;

  update public.cards_jogadores
  set posicao = p_posicao
  where jogador_id = p_jogador_id;
end;
$$;

revoke all on function public.definir_posicao_jogador(bigint, text) from public, anon;
grant execute on function public.definir_posicao_jogador(bigint, text) to authenticated;


-- =========================================================
-- 4. DADOS DOS PRÊMIOS
-- p_ano null = todos os anos.
-- Gols e assistências somam o histórico todo do período.
-- Jogos, vitórias e gols sofridos usados na defesa vêm só de
-- lançamentos que informaram "jogos" (> 0).
-- =========================================================

create or replace function public.obter_premios(
  p_racha_id bigint,
  p_ano      integer default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_resultado jsonb;
begin
  perform public.exigir_membro_racha(p_racha_id);

  with base as (
    select
      ep.jogador_id,
      sum(ep.gols)::integer as gols,
      sum(ep.assistencias)::integer as assistencias,
      sum(ep.jogos)::integer as jogos,
      coalesce(sum(ep.vitorias) filter (where ep.jogos > 0), 0)::integer
        as vitorias_com_jogos,
      coalesce(sum(ep.gols_sofridos) filter (where ep.jogos > 0), 0)::integer
        as gols_sofridos,
      coalesce(sum(ep.gols) filter (where ep.jogos > 0), 0)::integer
        as gols_com_jogos,
      coalesce(sum(ep.assistencias) filter (where ep.jogos > 0), 0)::integer
        as assistencias_com_jogos
    from public.estatisticas_partida ep
    join public.partidas pa
      on pa.id = ep.partida_id
    where pa.racha_id = p_racha_id
      and (p_ano is null or extract(year from pa.data)::integer = p_ano)
    group by ep.jogador_id
  )
  select jsonb_build_object(
    'ano', p_ano,
    'jogadores', coalesce(
      jsonb_agg(
        jsonb_build_object(
          'jogador_id', j.id,
          'nome', j.nome,
          'apelido', p.apelido,
          'foto_url', p.foto_url,
          'posicao', c.posicao,
          'gols', b.gols,
          'assistencias', b.assistencias,
          'jogos', b.jogos,
          'vitorias', b.vitorias_com_jogos,
          'gols_sofridos', b.gols_sofridos,
          'gols_com_jogos', b.gols_com_jogos,
          'assistencias_com_jogos', b.assistencias_com_jogos
        )
        order by j.nome
      ),
      '[]'::jsonb
    )
  )
  into v_resultado
  from base b
  join public.jogadores j
    on j.id = b.jogador_id
   and j.ativo = true
   and j.racha_id = p_racha_id
  left join public.perfis p
    on p.jogador_id = j.id
  left join public.cards_jogadores c
    on c.jogador_id = j.id;

  return v_resultado;
end;
$$;

revoke all on function public.obter_premios(bigint, integer) from public, anon;
grant execute on function public.obter_premios(bigint, integer) to authenticated;


commit;

notify pgrst, 'reload schema';
