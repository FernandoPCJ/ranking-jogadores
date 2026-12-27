import {
  ArrowLeftRight,
  LogOut,
  UserPlus,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../contexts/AuthContext'
import type { Racha } from '../contexts/RachaContext'
import { supabase } from '../lib/supabase'

/*
 * Aparece quando a pessoa está logada, mas ainda não tem perfil
 * no racha escolhido. Ao confirmar, o banco cria um jogador e um
 * perfil novos (zerados) só para este racha.
 */
function ParticiparRacha({ racha }: { racha: Racha }) {
  const navigate = useNavigate()
  const { usuario, recarregarPerfil } = useAuth()

  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  async function participar() {
    setEnviando(true)
    setErro('')

    const { error } = await supabase.rpc(
      'entrar_no_racha',
      { p_racha_id: racha.id },
    )

    if (error) {
      console.error('Erro ao entrar no racha:', error)
      setErro(
        'Não foi possível entrar neste racha. Tente novamente.',
      )
      setEnviando(false)
      return
    }

    recarregarPerfil()
  }

  async function sair() {
    await supabase.auth.signOut()
    navigate('/', { replace: true })
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-white">
      <section className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400">
          <UserPlus size={28} />
        </div>

        <h1 className="mt-5 text-2xl font-bold">
          Entrar no {racha.nome}?
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-400">
          Sua conta
          {usuario?.email ? (
            <strong className="text-slate-200">
              {' '}
              {usuario.email}
            </strong>
          ) : null}{' '}
          ainda não participa deste racha. Ao entrar, você
          ganha um perfil novo aqui, com números zerados e
          separados dos outros rachas.
        </p>

        {erro && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {erro}
          </p>
        )}

        <button
          type="button"
          onClick={participar}
          disabled={enviando}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {enviando ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : (
            <UserPlus size={19} />
          )}
          {enviando
            ? 'Entrando...'
            : `Participar do ${racha.nome}`}
        </button>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            disabled={enviando}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-3 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-60"
          >
            <ArrowLeftRight size={16} />
            Outro racha
          </button>

          <button
            type="button"
            onClick={sair}
            disabled={enviando}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-3 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-red-500/10 hover:text-red-300 disabled:opacity-60"
          >
            <LogOut size={16} />
            Sair
          </button>
        </div>
      </section>
    </main>
  )
}

export default ParticiparRacha
