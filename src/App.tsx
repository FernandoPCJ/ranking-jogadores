import {
  Navigate,
  Route,
  Routes,
} from 'react-router'
import AdminRoute from './components/AdminRoute'
import ProtectedRoute from './components/ProtectedRoute'
import AdminJogadores from './pages/AdminJogadores'
import AdminRegistrarRacha from './pages/AdminRegistrarRacha'
import CriarConta from './pages/CriarConta'
import DashboardPage from './pages/DashboardPage'
import EscolherRacha from './pages/EscolherRacha'
import EsqueciSenha from './pages/EsqueciSenha'
import HallDaFama from './pages/HallDaFama'
import Login from './pages/Login'
import MeuCard from './pages/MeuCard'
import MeuPerfil from './pages/MeuPerfil'
import PerfilJogador from './pages/PerfilJogador'
import Premios from './pages/Premios'
import Ranking from './pages/Ranking'
import RedefinirSenha from './pages/RedefinirSenha'
import Rankings from './pages/Rankings'
import SelecaoSemana from './pages/SelecaoSemana'
import Temporadas from './pages/Temporadas'

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={<EscolherRacha />}
      />

      <Route
        path="/entrar"
        element={<Login />}
      />

      <Route
        path="/criar-conta"
        element={<CriarConta />}
      />

      <Route
        path="/esqueci-senha"
        element={<EsqueciSenha />}
      />

      <Route
        path="/redefinir-senha"
        element={<RedefinirSenha />}
      />

      <Route element={<ProtectedRoute />}>
        <Route
          path="/inicio"
          element={<DashboardPage />}
        />

        <Route
          path="/ranking"
          element={<Rankings />}
        />

        <Route
          path="/ranking/gols"
          element={
            <Navigate
              to="/ranking"
              replace
            />
          }
        />

        <Route
          path="/ranking/assistencias"
          element={
            <Navigate
              to="/ranking"
              replace
            />
          }
        />

        <Route
          path="/ranking/vitorias"
          element={
            <Navigate
              to="/ranking"
              replace
            />
          }
        />

        <Route
          path="/ranking/estrelas"
          element={
            <Ranking tipo="estrelas" />
          }
        />

        <Route
          path="/selecao-da-semana"
          element={<SelecaoSemana />}
        />

        <Route
          path="/hall-da-fama"
          element={<HallDaFama />}
        />

        <Route
          path="/temporadas"
          element={<Temporadas />}
        />

        <Route
          path="/premios"
          element={<Premios />}
        />

        <Route
          path="/meu-perfil"
          element={<MeuPerfil />}
        />

        <Route
          path="/meu-card"
          element={<MeuCard />}
        />

        <Route
          path="/jogador/:id"
          element={<PerfilJogador />}
        />

        <Route element={<AdminRoute />}>
          <Route
            path="/admin/jogadores"
            element={<AdminJogadores />}
          />

          <Route
            path="/admin/registrar-racha"
            element={<AdminRegistrarRacha />}
          />
        </Route>
      </Route>

      <Route
        path="*"
        element={
          <Navigate
            to="/"
            replace
          />
        }
      />
    </Routes>
  )
}

export default App