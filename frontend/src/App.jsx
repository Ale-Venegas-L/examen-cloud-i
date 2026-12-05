import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { useAuth } from 'react-oidc-context'
import { Home } from './pages/Home'
import { Pedidos } from './pages/Pedidos'
import { KafkaDemo } from './pages/KafkaDemo'
import './App.css'

function App() {
  const { user, isLoading, signinRedirect, signoutRedirect } = useAuth()

  if (isLoading) {
    return <div>Loading...</div>
  }

  if (user?.isAuthenticated) {
    return (
      <div>
        <pre>Hola: {user.profile?.email}</pre>

        <button onClick={() => signoutRedirect()}>Sign out</button>
      </div>
    )
  }

  return (
    <Router>
      <div>
        <button onClick={() => signinRedirect({ redirect_uri: "https://d84l1y8p4kdic.cloudfront.net" })}>Sign in</button>

        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/pedidos" element={<Pedidos />} />
          <Route path="/kafka" element={<KafkaDemo />} />
          <Route path="/login" element={<Home />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App