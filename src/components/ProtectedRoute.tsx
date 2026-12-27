import {
  Navigate,
  Outlet,
  useLocation,
} from 'react-router'
import { useAuth } from '../contexts/AuthContext'
import { useRacha } from '../contexts/RachaContext'
import ParticiparRacha from './ParticiparRacha'

function ProtectedRoute() {
  const { sessao, perfil, carregando } = useAuth()
  const { racha } = useRacha()
  const location = useLocation()

  // Sem racha escolhido, volta para a tela de escolha.
  if (!racha) {
    return <Navigate to="/" replace />
  }

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 text-white">
        <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">
          <div className="mx-auto h-11 w-11 animate-spin rounded-full border-4 border-slate-700 border-t-emerald-500" />

          <h1 className="mt-5 text-xl font-bold">
            Verificando acesso
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Aguarde enquanto validamos sua sessão.
          </p>
        </section>
      </main>
    )
  }

  if (!sessao) {
    const origem = `${location.pathname}${location.search}${location.hash}`

    return (
      <Navigate
        to="/entrar"
        replace
        state={{ origem }}
      />
    )
  }

  // Logado, mas ainda sem perfil neste racha.
  if (!perfil) {
    return <ParticiparRacha racha={racha} />
  }

  return <Outlet />
}

export default ProtectedRoute