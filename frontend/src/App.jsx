import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Home } from './pages/Home'
import { Pedidos } from './pages/Pedidos'
import { Header } from './components/Header';  // ← Importar Header
import { KafkaDemo } from './pages/KafkaDemo'

function App() {
  return (
    <Router>
      <div className="container">
        <Header />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/rabbitmq" element={<Pedidos />} />
          <Route path="/kafka" element={<KafkaDemo />} />
          <Route path="/login" element={<Home />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App