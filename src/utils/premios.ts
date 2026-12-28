/*
 * Cálculo dos prêmios por posição.
 *
 * Os pesos ficam aqui para serem fáceis de ajustar.
 * Cada componente vai de 0 a 1:
 *
 * - defesa:  1 = sofreu menos gols por jogo entre os concorrentes,
 *            0 = sofreu mais.
 * - vitorias: vitórias / jogos.
 * - ataque:  (gols + assistências) por jogo, em relação a quem
 *            mais participou de gols.
 *
 * Nota = 100 × (peso_defesa × defesa + peso_vitorias × vitórias
 *              + peso_ataque × ataque)
 */

export type JogadorPremio = {
  jogador_id: number
  nome: string
  apelido: string | null
  foto_url: string | null
  posicao: string | null
  gols: number
  assistencias: number
  jogos: number
  vitorias: number
  gols_sofridos: number
  gols_com_jogos: number
  assistencias_com_jogos: number
}

export type Pesos = {
  defesa: number
  vitorias: number
  ataque: number
}

export type GrupoPosicao = {
  chave: string
  titulo: string
  premio: string
  posicoes: string[]
  /** null = ranking pela menor média de gols sofridos (goleiro). */
  pesos: Pesos | null
}

export const GRUPOS_POSICAO: GrupoPosicao[] = [
  {
    chave: 'goleiro',
    titulo: 'Goleiro',
    premio: 'Menos vazado',
    posicoes: ['GOL'],
    pesos: null,
  },
  {
    chave: 'zagueiro',
    titulo: 'Zagueiro',
    premio: 'Melhor zagueiro',
    posicoes: ['ZAG'],
    pesos: { defesa: 0.6, vitorias: 0.3, ataque: 0.1 },
  },
  {
    chave: 'lateral',
    titulo: 'Lateral',
    premio: 'Melhor lateral',
    posicoes: ['LE', 'LD'],
    pesos: { defesa: 0.4, vitorias: 0.3, ataque: 0.3 },
  },
  {
    chave: 'volante',
    titulo: 'Volante',
    premio: 'Melhor volante',
    posicoes: ['VOL'],
    pesos: { defesa: 0.45, vitorias: 0.35, ataque: 0.2 },
  },
  {
    chave: 'meia',
    titulo: 'Meia',
    premio: 'Melhor meia',
    posicoes: ['MC', 'MEI'],
    pesos: { defesa: 0.15, vitorias: 0.35, ataque: 0.5 },
  },
  {
    chave: 'atacante',
    titulo: 'Atacante',
    premio: 'Melhor atacante',
    posicoes: ['PE', 'PD', 'ATA'],
    pesos: { defesa: 0, vitorias: 0.3, ataque: 0.7 },
  },
]

export const NOMES_POSICAO: Record<string, string> = {
  GOL: 'Goleiro',
  ZAG: 'Zagueiro',
  LE: 'Lateral esquerdo',
  LD: 'Lateral direito',
  VOL: 'Volante',
  MC: 'Meio-campo',
  MEI: 'Meia',
  PE: 'Ponta esquerda',
  PD: 'Ponta direita',
  ATA: 'Atacante',
}

export type Concorrente = JogadorPremio & {
  mediaSofridos: number
  aproveitamento: number
  participacoesPorJogo: number
  componentes: {
    defesa: number
    vitorias: number
    ataque: number
  }
}

export type ResultadoGrupo = GrupoPosicao & {
  ranking: (Concorrente & { nota: number })[]
}

function limitar(valor: number) {
  return Math.min(Math.max(valor, 0), 1)
}

export function calcularPremios(
  jogadores: JogadorPremio[],
  minimoJogos: number,
): {
  grupos: ResultadoGrupo[]
  semPosicao: JogadorPremio[]
  concorrentes: number
} {
  const elegiveis = jogadores.filter(
    (jogador) =>
      jogador.jogos > 0 &&
      jogador.jogos >= minimoJogos,
  )

  const base = elegiveis.map((jogador) => ({
    ...jogador,
    mediaSofridos:
      jogador.gols_sofridos / jogador.jogos,
    aproveitamento: limitar(
      jogador.vitorias / jogador.jogos,
    ),
    participacoesPorJogo:
      (jogador.gols_com_jogos +
        jogador.assistencias_com_jogos) /
      jogador.jogos,
  }))

  // Normaliza em relação a todos os concorrentes do período.
  const maiorMedia = Math.max(
    0,
    ...base.map((item) => item.mediaSofridos),
  )

  const maiorParticipacao = Math.max(
    0,
    ...base.map((item) => item.participacoesPorJogo),
  )

  const concorrentes: Concorrente[] = base.map(
    (item) => ({
      ...item,
      componentes: {
        defesa:
          maiorMedia > 0
            ? limitar(1 - item.mediaSofridos / maiorMedia)
            : 1,
        vitorias: item.aproveitamento,
        ataque:
          maiorParticipacao > 0
            ? limitar(
                item.participacoesPorJogo /
                  maiorParticipacao,
              )
            : 0,
      },
    }),
  )

  const grupos = GRUPOS_POSICAO.map((grupo) => {
    const doGrupo = concorrentes.filter(
      (item) =>
        item.posicao !== null &&
        grupo.posicoes.includes(item.posicao),
    )

    const ranking = doGrupo
      .map((item) => {
        const pesos = grupo.pesos

        const nota = pesos
          ? Math.round(
              100 *
                (pesos.defesa * item.componentes.defesa +
                  pesos.vitorias *
                    item.componentes.vitorias +
                  pesos.ataque * item.componentes.ataque),
            )
          : Math.round(100 * item.componentes.defesa)

        return { ...item, nota }
      })
      .sort((a, b) => {
        if (!grupo.pesos) {
          // Goleiro: menor média de gols sofridos vence.
          return (
            a.mediaSofridos - b.mediaSofridos ||
            b.aproveitamento - a.aproveitamento ||
            b.jogos - a.jogos ||
            a.nome.localeCompare(b.nome, 'pt-BR')
          )
        }

        return (
          b.nota - a.nota ||
          b.jogos - a.jogos ||
          a.nome.localeCompare(b.nome, 'pt-BR')
        )
      })

    return { ...grupo, ranking }
  })

  const semPosicao = elegiveis.filter(
    (jogador) => !jogador.posicao,
  )

  return {
    grupos,
    semPosicao,
    concorrentes: elegiveis.length,
  }
}

export function lideres(
  jogadores: JogadorPremio[],
  campo: 'gols' | 'assistencias',
  quantidade = 3,
) {
  return jogadores
    .filter((jogador) => jogador[campo] > 0)
    .sort(
      (a, b) =>
        b[campo] - a[campo] ||
        a.nome.localeCompare(b.nome, 'pt-BR'),
    )
    .slice(0, quantidade)
}
