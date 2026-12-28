import {
  Award,
  Goal,
  Handshake,
  Info,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { Link } from 'react-router'
import Header from '../components/Header'
import { useAuth } from '../contexts/AuthContext'
import { useRachaId } from '../contexts/RachaContext'
import { supabase } from '../lib/supabase'
import {
  GRUPOS_POSICAO,
  NOMES_POSICAO,
  calcularPremios,
  lideres,
  type JogadorPremio,
  type ResultadoGrupo,
} from '../utils/premios'

const OPCOES_MINIMO = [1, 3, 5, 10]

function nomeExibicao(jogador: {
  nome: string
  apelido: string | null
}) {
  return jogador.apelido || jogador.nome
}

function medalha(posicao: number) {
  return ['🥇', '🥈', '🥉'][posicao] ?? `${posicao + 1}º`
}

function formatarMedia(valor: number) {
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  })
}

function porcentagem(valor: number) {
  return `${Math.round(valor * 100)}%`
}

function Avatar({
  jogador,
  tamanho = 'h-11 w-11',
}: {
  jogador: JogadorPremio
  tamanho?: string
}) {
  const nome = nomeExibicao(jogador)

  if (jogador.foto_url) {
    return (
      <img
        src={jogador.foto_url}
        alt=""
        className={`${tamanho} shrink-0 rounded-xl object-cover object-top`}
      />
    )
  }

  return (
    <div
      className={`${tamanho} flex shrink-0 items-center justify-center rounded-xl bg-slate-800 font-black text-slate-500`}
    >
      {nome.charAt(0).toUpperCase()}
    </div>
  )
}

function CardGrupo({
  grupo,
}: {
  grupo: ResultadoGrupo
}) {
  const top = grupo.ranking.slice(0, 3)
  const ehGoleiro = grupo.pesos === null

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-slate-800 bg-slate-900">
      <header className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            {grupo.titulo}
          </p>

          <h3 className="mt-1 text-lg font-black">
            {grupo.premio}
          </h3>
        </div>

        <span className="shrink-0 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[10px] font-semibold text-slate-400">
          {grupo.posicoes.join(' · ')}
        </span>
      </header>

      {top.length === 0 ? (
        <p className="flex-1 px-5 py-8 text-center text-sm text-slate-500">
          Ninguém dessa posição atingiu o mínimo de jogos.
        </p>
      ) : (
        <ol className="flex-1 divide-y divide-slate-800">
          {top.map((jogador, indice) => (
            <li key={jogador.jogador_id}>
              <Link
                to={`/jogador/${jogador.jogador_id}`}
                className={`flex items-center gap-3 px-5 py-3 transition hover:bg-slate-800/40 ${
                  indice === 0 ? 'bg-emerald-500/5' : ''
                }`}
              >
                <span className="w-7 shrink-0 text-center text-lg">
                  {medalha(indice)}
                </span>

                <Avatar jogador={jogador} />

                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">
                    {nomeExibicao(jogador)}
                  </p>

                  <p className="truncate text-[11px] text-slate-500">
                    {jogador.jogos} jogos ·{' '}
                    {porcentagem(jogador.aproveitamento)} vitórias ·{' '}
                    {formatarMedia(jogador.mediaSofridos)} sofridos/jogo
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  {ehGoleiro ? (
                    <>
                      <p className="text-lg font-black text-emerald-300">
                        {formatarMedia(jogador.mediaSofridos)}
                      </p>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">
                        gols/jogo
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-lg font-black text-emerald-300">
                        {jogador.nota}
                      </p>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">
                        nota
                      </p>
                    </>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </article>
  )
}

function CardLider({
  titulo,
  Icone,
  cor,
  jogadores,
  campo,
}: {
  titulo: string
  Icone: typeof Goal
  cor: string
  jogadores: JogadorPremio[]
  campo: 'gols' | 'assistencias'
}) {
  return (
    <article className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900">
      <header className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 ${cor}`}
        >
          <Icone size={20} />
        </span>

        <h3 className="text-lg font-black">{titulo}</h3>
      </header>

      {jogadores.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-slate-500">
          Sem registros no período.
        </p>
      ) : (
        <ol className="divide-y divide-slate-800">
          {jogadores.map((jogador, indice) => (
            <li key={jogador.jogador_id}>
              <Link
                to={`/jogador/${jogador.jogador_id}`}
                className="flex items-center gap-3 px-5 py-3 transition hover:bg-slate-800/40"
              >
                <span className="w-7 shrink-0 text-center text-lg">
                  {medalha(indice)}
                </span>

                <Avatar jogador={jogador} />

                <p className="min-w-0 flex-1 truncate font-bold">
                  {nomeExibicao(jogador)}
                </p>

                <p className={`shrink-0 text-lg font-black ${cor}`}>
                  {jogador[campo]}
                </p>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </article>
  )
}

function Premios() {
  const rachaId = useRachaId()
  const { perfil } = useAuth()
  const ehAdmin = perfil?.tipo === 'admin'

  const anoAtual = new Date().getFullYear()

  const [anos, setAnos] = useState<number[]>([])
  const [periodo, setPeriodo] = useState<string>(
    String(anoAtual),
  )
  const [minimoJogos, setMinimoJogos] = useState(3)

  const [jogadores, setJogadores] = useState<
    JogadorPremio[]
  >([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let cancelado = false

    supabase
      .rpc('obter_temporadas_disponiveis', {
        p_racha_id: rachaId,
      })
      .then(({ data, error }) => {
        if (cancelado || error) {
          return
        }

        const lista = ((data as number[] | null) ?? [])
          .map(Number)
          .filter(Number.isInteger)

        setAnos(lista)

        if (lista.length > 0 && !lista.includes(anoAtual)) {
          setPeriodo(String(lista[0]))
        }
      })

    return () => {
      cancelado = true
    }
  }, [rachaId, anoAtual])

  const carregar = useCallback(async () => {
    setCarregando(true)
    setErro('')

    const { data, error } = await supabase.rpc(
      'obter_premios',
      {
        p_racha_id: rachaId,
        p_ano:
          periodo === 'geral' ? null : Number(periodo),
      },
    )

    if (error) {
      console.error('Erro ao carregar prêmios:', error)
      setErro('Não foi possível carregar os prêmios.')
      setJogadores([])
      setCarregando(false)
      return
    }

    setJogadores(
      ((data as { jogadores?: JogadorPremio[] } | null)
        ?.jogadores ?? []) as JogadorPremio[],
    )
    setCarregando(false)
  }, [rachaId, periodo])

  useEffect(() => {
    carregar()
  }, [carregar])

  const resultado = useMemo(
    () => calcularPremios(jogadores, minimoJogos),
    [jogadores, minimoJogos],
  )

  const artilheiros = useMemo(
    () => lideres(jogadores, 'gols'),
    [jogadores],
  )

  const assistentes = useMemo(
    () => lideres(jogadores, 'assistencias'),
    [jogadores],
  )

  const anosOpcoes = anos.includes(anoAtual)
    ? anos
    : [anoAtual, ...anos]

  const semDadosDefesa = jogadores.every(
    (jogador) => jogador.jogos === 0,
  )

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Header />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-5 sm:py-8">
        <section className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-emerald-400">
              <Award size={21} />

              <p className="text-sm font-semibold">
                Premiação
              </p>
            </div>

            <h2 className="mt-2 text-3xl font-black">
              Prêmios
            </h2>

            <p className="mt-2 max-w-3xl text-slate-400">
              Artilheiro, líder de assistências, menos vazado e os melhores de cada posição.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Período"
              value={periodo}
              onChange={(event) =>
                setPeriodo(event.target.value)
              }
              className="h-11 rounded-xl border border-slate-700 bg-slate-900 px-4 font-bold text-white outline-none focus:border-emerald-500"
            >
              {anosOpcoes.map((ano) => (
                <option key={ano} value={String(ano)}>
                  Temporada {ano}
                </option>
              ))}

              <option value="geral">Todos os anos</option>
            </select>

            <select
              aria-label="Mínimo de jogos"
              value={minimoJogos}
              onChange={(event) =>
                setMinimoJogos(Number(event.target.value))
              }
              className="h-11 rounded-xl border border-slate-700 bg-slate-900 px-4 font-bold text-white outline-none focus:border-emerald-500"
            >
              {OPCOES_MINIMO.map((valor) => (
                <option key={valor} value={valor}>
                  Mín. {valor} {valor === 1 ? 'jogo' : 'jogos'}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={carregar}
              disabled={carregando}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
              title="Atualizar"
            >
              <RefreshCw
                size={18}
                className={carregando ? 'animate-spin' : ''}
              />
            </button>
          </div>
        </section>

        {erro && (
          <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            {erro}
          </div>
        )}

        {carregando ? (
          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900"
              />
            ))}
          </div>
        ) : (
          <>
            <section className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
              <CardLider
                titulo="Artilheiro"
                Icone={Goal}
                cor="text-emerald-400"
                jogadores={artilheiros}
                campo="gols"
              />

              <CardLider
                titulo="Líder de assistências"
                Icone={Handshake}
                cor="text-purple-400"
                jogadores={assistentes}
                campo="assistencias"
              />
            </section>

            <section className="mt-10">
              <div className="flex items-center gap-2">
                <ShieldCheck size={20} className="text-emerald-400" />
                <h3 className="text-xl font-black">
                  Prêmios por posição
                </h3>
              </div>

              <p className="mt-1 text-sm text-slate-500">
                {resultado.concorrentes} jogador(es) com pelo menos {minimoJogos}{' '}
                {minimoJogos === 1 ? 'jogo' : 'jogos'} registrado(s). A posição vem do card de cada jogador.
              </p>

              {semDadosDefesa ? (
                <div className="mt-5 rounded-2xl border border-amber-500/20 bg-amber-500/10 p-5 text-sm leading-6 text-amber-200">
                  Ainda não há rachas registrados com <strong>jogos</strong> e{' '}
                  <strong>gols sofridos</strong> neste período. Os prêmios por posição aparecem
                  assim que o admin registrar os próximos rachas com esses campos preenchidos.
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {resultado.grupos.map((grupo) => (
                    <CardGrupo key={grupo.chave} grupo={grupo} />
                  ))}
                </div>
              )}

              {resultado.semPosicao.length > 0 && (
                <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-400">
                  <strong className="text-slate-200">Sem posição no card:</strong>{' '}
                  {resultado.semPosicao
                    .map((jogador) => nomeExibicao(jogador))
                    .join(', ')}
                  . Eles não concorrem aos prêmios por posição.
                  {ehAdmin && (
                    <>
                      {' '}
                      Defina a posição em{' '}
                      <Link
                        to="/admin/jogadores"
                        className="font-semibold text-emerald-400 hover:text-emerald-300"
                      >
                        Admin → Jogadores
                      </Link>
                      .
                    </>
                  )}
                </div>
              )}
            </section>

            <section className="mt-10 rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <Info size={18} className="text-sky-400" />
                <h3 className="font-bold">Como a nota é calculada</h3>
              </div>

              <ul className="mt-3 space-y-1.5 text-sm leading-6 text-slate-400">
                <li>
                  <strong className="text-slate-200">Menos vazado:</strong> goleiro com a menor média
                  de gols sofridos por jogo.
                </li>
                <li>
                  <strong className="text-slate-200">Defesa:</strong> quanto menos gols o time sofreu
                  por jogo, maior (comparado com todos os jogadores do período).
                </li>
                <li>
                  <strong className="text-slate-200">Vitórias:</strong> porcentagem de jogos vencidos.
                </li>
                <li>
                  <strong className="text-slate-200">Ataque:</strong> gols + assistências por jogo,
                  comparado com quem mais participou de gols.
                </li>
              </ul>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <thead className="text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Posição</th>
                      <th className="px-3 py-2 text-center">Defesa</th>
                      <th className="px-3 py-2 text-center">Vitórias</th>
                      <th className="px-3 py-2 text-center">Ataque</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300">
                    {GRUPOS_POSICAO.filter((grupo) => grupo.pesos).map(
                      (grupo) => (
                        <tr key={grupo.chave}>
                          <td className="py-2 pr-4 font-semibold">
                            {grupo.titulo}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              ({grupo.posicoes
                                .map((sigla) => NOMES_POSICAO[sigla] ?? sigla)
                                .join(', ')})
                            </span>
                          </td>
                          <td className="px-3 py-2 text-center">
                            {porcentagem(grupo.pesos?.defesa ?? 0)}
                          </td>
                          <td className="px-3 py-2 text-center">
                            {porcentagem(grupo.pesos?.vitorias ?? 0)}
                          </td>
                          <td className="px-3 py-2 text-center">
                            {porcentagem(grupo.pesos?.ataque ?? 0)}
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  )
}

export default Premios
