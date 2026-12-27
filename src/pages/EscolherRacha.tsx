import {
  ChevronRight,
  RefreshCw,
  UsersRound,
} from 'lucide-react'
import { useNavigate } from 'react-router'
import { useAuth } from '../contexts/AuthContext'
import {
  useRacha,
  type Racha,
} from '../contexts/RachaContext'

function EscolherRacha() {
  const navigate = useNavigate()
  const { sessao } = useAuth()

  const {
    rachas,
    carregandoRachas,
    erroRachas,
    recarregarRachas,
    racha: rachaAtual,
    selecionarRacha,
  } = useRacha()

  function escolher(racha: Racha) {
    selecionarRacha(racha)

    // Já logado: vai direto para o racha. Senão, para o login.
    navigate(sessao ? '/inicio' : '/entrar', {
      replace: false,
    })
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
        <header className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500 text-3xl">
            ⚽
          </div>

          <h1 className="text-3xl font-bold text-white">
            Ranking de Jogadores
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Escolha o seu racha para continuar.
          </p>
        </header>

        {carregandoRachas ? (
          <div className="space-y-3">
            {[0, 1].map((item) => (
              <div
                key={item}
                className="h-[72px] animate-pulse rounded-2xl border border-slate-800 bg-slate-950/60"
              />
            ))}
          </div>
        ) : erroRachas ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-5 text-center">
            <p className="text-sm text-red-300">
              {erroRachas}
            </p>

            <button
              type="button"
              onClick={recarregarRachas}
              className="mx-auto mt-4 flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-600"
            >
              <RefreshCw size={16} />
              Tentar novamente
            </button>
          </div>
        ) : rachas.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-500">
            Nenhum racha cadastrado ainda.
          </p>
        ) : (
          <ul className="space-y-3">
            {rachas.map((racha) => {
              const atual =
                rachaAtual?.id === racha.id

              return (
                <li key={racha.id}>
                  <button
                    type="button"
                    onClick={() => escolher(racha)}
                    className={`group flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${
                      atual
                        ? 'border-emerald-500/50 bg-emerald-500/10'
                        : 'border-slate-800 bg-slate-950/40 hover:border-emerald-500/40 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                      <UsersRound size={22} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-bold text-white">
                        {racha.nome}
                      </span>

                      {atual && (
                        <span className="mt-0.5 block text-xs text-emerald-400">
                          Último racha acessado
                        </span>
                      )}
                    </span>

                    <ChevronRight
                      size={20}
                      className="shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-emerald-400"
                    />
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        <p className="mt-8 text-center text-xs text-slate-500">
          Você usa o mesmo e-mail e senha em todos os rachas.
        </p>
      </section>
    </main>
  )
}

export default EscolherRacha
