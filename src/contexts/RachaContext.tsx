import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from '../lib/supabase'

export type Racha = {
  id: number
  nome: string
}

type RachaContextValue = {
  /** Lista de rachas cadastrados (tela inicial). */
  rachas: Racha[]
  carregandoRachas: boolean
  erroRachas: string | null
  recarregarRachas: () => Promise<void>

  /** Racha escolhido pelo usuário, ou null. */
  racha: Racha | null
  selecionarRacha: (racha: Racha) => void
  limparRacha: () => void
}

const CHAVE_ARMAZENAMENTO = 'ranking:racha-selecionado'

const RachaContext = createContext<
  RachaContextValue | undefined
>(undefined)

function lerRachaSalvo(): Racha | null {
  try {
    const texto = window.localStorage.getItem(
      CHAVE_ARMAZENAMENTO,
    )

    if (!texto) {
      return null
    }

    const valor = JSON.parse(texto) as Partial<Racha>

    if (
      typeof valor.id === 'number' &&
      typeof valor.nome === 'string'
    ) {
      return { id: valor.id, nome: valor.nome }
    }
  } catch {
    // Armazenamento indisponível ou valor inválido.
  }

  return null
}

function salvarRacha(racha: Racha | null) {
  try {
    if (racha) {
      window.localStorage.setItem(
        CHAVE_ARMAZENAMENTO,
        JSON.stringify(racha),
      )
    } else {
      window.localStorage.removeItem(
        CHAVE_ARMAZENAMENTO,
      )
    }
  } catch {
    // Sem armazenamento: o racha vale só nesta aba.
  }
}

export function RachaProvider({
  children,
}: {
  children: ReactNode
}) {
  const [racha, setRacha] = useState<Racha | null>(
    lerRachaSalvo,
  )

  const [rachas, setRachas] = useState<Racha[]>([])

  const [carregandoRachas, setCarregandoRachas] =
    useState(true)

  const [erroRachas, setErroRachas] = useState<
    string | null
  >(null)

  const recarregarRachas = useCallback(async () => {
    setCarregandoRachas(true)
    setErroRachas(null)

    const { data, error } = await supabase.rpc(
      'listar_rachas_publicos',
    )

    if (error) {
      console.error('Erro ao carregar rachas:', error)
      setErroRachas(
        'Não foi possível carregar a lista de rachas.',
      )
      setCarregandoRachas(false)
      return
    }

    const lista = ((data as Racha[] | null) ?? []).map(
      (item) => ({
        id: Number(item.id),
        nome: item.nome,
      }),
    )

    setRachas(lista)
    setCarregandoRachas(false)

    // Mantém o nome do racha salvo atualizado e descarta
    // um racha que deixou de existir.
    setRacha((atual) => {
      if (!atual) {
        return atual
      }

      const encontrado = lista.find(
        (item) => item.id === atual.id,
      )

      const proximo = encontrado ?? null
      salvarRacha(proximo)
      return proximo
    })
  }, [])

  useEffect(() => {
    recarregarRachas()
  }, [recarregarRachas])

  const selecionarRacha = useCallback(
    (novo: Racha) => {
      salvarRacha(novo)
      setRacha(novo)
    },
    [],
  )

  const limparRacha = useCallback(() => {
    salvarRacha(null)
    setRacha(null)
  }, [])

  const valor = useMemo<RachaContextValue>(
    () => ({
      rachas,
      carregandoRachas,
      erroRachas,
      recarregarRachas,
      racha,
      selecionarRacha,
      limparRacha,
    }),
    [
      rachas,
      carregandoRachas,
      erroRachas,
      recarregarRachas,
      racha,
      selecionarRacha,
      limparRacha,
    ],
  )

  return (
    <RachaContext.Provider value={valor}>
      {children}
    </RachaContext.Provider>
  )
}

export function useRacha() {
  const contexto = useContext(RachaContext)

  if (!contexto) {
    throw new Error(
      'useRacha precisa ser usado dentro de RachaProvider.',
    )
  }

  return contexto
}

/**
 * Id do racha atual. Use apenas em páginas protegidas,
 * onde o ProtectedRoute já garante que há um racha escolhido.
 */
export function useRachaId(): number {
  const { racha } = useRacha()

  if (!racha) {
    throw new Error(
      'Nenhum racha selecionado nesta página.',
    )
  }

  return racha.id
}
