import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { useRacha } from './RachaContext'

export type TipoPerfil = 'admin' | 'jogador'

export type Perfil = {
  id: string
  nome: string
  tipo: TipoPerfil
  racha_id: number
  jogador_id: number | null
}

type AuthContextValue = {
  sessao: Session | null
  usuario: User | null
  /** Perfil do usuário no racha escolhido (null se ainda não participa). */
  perfil: Perfil | null
  carregando: boolean
  recarregarPerfil: () => void
}

type AuthProviderProps = {
  children: ReactNode
}

const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
)

export function AuthProvider({ children }: AuthProviderProps) {
  const [sessao, setSessao] = useState<Session | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)

  const [carregandoSessao, setCarregandoSessao] =
    useState(true)

  const { racha } = useRacha()
  const rachaId = racha?.id ?? null

  /*
   * Chave "usuário:racha" do perfil já carregado. Trocar de racha
   * ou de usuário dispara uma nova consulta.
   */
  const [perfilCarregadoPara, setPerfilCarregadoPara] =
    useState<string | null>(null)

  const [versaoPerfil, setVersaoPerfil] = useState(0)

  const recarregarPerfil = useCallback(() => {
    setVersaoPerfil((atual) => atual + 1)
  }, [])

  useEffect(() => {
    let componenteAtivo = true

    async function carregarSessaoInicial() {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession()

      if (!componenteAtivo) {
        return
      }

      if (error) {
        console.error('Erro ao recuperar sessão:', error)
      }

      setSessao(session)
      setCarregandoSessao(false)
    }

    carregarSessaoInicial()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, session) => {
      setSessao(session)
      setCarregandoSessao(false)

      if (!session) {
        setPerfil(null)
        setPerfilCarregadoPara(null)
      }
    })

    return () => {
      componenteAtivo = false
      subscription.unsubscribe()
    }
  }, [])

  const usuarioAtualId = sessao?.user.id ?? null

  const chavePerfil =
    usuarioAtualId && rachaId !== null
      ? `${usuarioAtualId}:${rachaId}:${versaoPerfil}`
      : null

  useEffect(() => {
    if (
      !usuarioAtualId ||
      rachaId === null ||
      !chavePerfil
    ) {
      setPerfil(null)
      setPerfilCarregadoPara(null)
      return
    }

    // Depois da validação, garantimos ao TypeScript os tipos.
    const usuarioIdValidado: string = usuarioAtualId
    const rachaIdValidado: number = rachaId
    const chaveValidada: string = chavePerfil

    let consultaCancelada = false

    async function carregarPerfil() {
      const { data, error } = await supabase
        .from('perfis')
        .select('id, nome, tipo, racha_id, jogador_id')
        .eq('id', usuarioIdValidado)
        .eq('racha_id', rachaIdValidado)
        .maybeSingle()

      if (consultaCancelada) {
        return
      }

      if (error) {
        console.error('Erro ao carregar perfil:', error)
      }

      setPerfil((data as Perfil | null) ?? null)
      setPerfilCarregadoPara(chaveValidada)
    }

    carregarPerfil()

    return () => {
      consultaCancelada = true
    }
  }, [usuarioAtualId, rachaId, chavePerfil])

  const carregandoPerfil =
    chavePerfil !== null &&
    perfilCarregadoPara !== chavePerfil

  const valor = useMemo<AuthContextValue>(
    () => ({
      sessao,
      usuario: sessao?.user ?? null,
      perfil,
      carregando: carregandoSessao || carregandoPerfil,
      recarregarPerfil,
    }),
    [
      sessao,
      perfil,
      carregandoSessao,
      carregandoPerfil,
      recarregarPerfil,
    ],
  )

  return (
    <AuthContext.Provider value={valor}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const contexto = useContext(AuthContext)

  if (!contexto) {
    throw new Error(
      'useAuth precisa ser usado dentro de AuthProvider.',
    )
  }

  return contexto
}