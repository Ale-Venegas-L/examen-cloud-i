import { useAuth } from 'react-oidc-context'
import { kafkaApi } from '../api/api'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export const KafkaDemo = () => {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [pedidos, setPedidos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Si no hay usuario, redirigir al login
  useEffect(() => {
    if (!user) {
      navigate('/login')
    }
  }, [user, navigate])

  // Cargar pedidos desde el microservicio Kafka (GET /api/pedidos)
  const fetchPedidos = async () => {
    try {
      setLoading(true)
      const response = await kafkaApi.get('/pedidos')
      setPedidos(response.data)
      setError(null)
    } catch (err) {
      setError('Error al cargar los pedidos de Kafka')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Enviar pedido al microservicio Kafka (POST /api/pedidos)
  const crearPedidoKafka = async (pedidoData) => {
    try {
      const response = await kafkaApi.post('/pedidos', pedidoData)
      return response.data
    } catch (err) {
      setError('Error al crear pedido en Kafka')
      console.error(err)
      throw err
    }
  }

  return (
    <section>
      <h2>Microservicio Kafka - Pedidos</h2>
      <p>Este demo usa Apache Kafka para el procesamiento y persistencia de pedidos.</p>

      <button
        onClick={fetchPedidos}
        style={{ marginBottom: '1rem' }}
        title="Actualizar lista de pedidos"
      >
        Actualizar lista
      </button>

      {loading && <p>Cargando...</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}

      {/* Sección de creación de pedidos */}
      <div class="card" style={{ marginTop: '1.5rem' }}>
        <h3>Crear nuevo pedido</h3>
        <form
          id="form-pedido-kafka"
          onSubmit={(e) => {
            e.preventDefault()
            const cliente = (e.target.cliente || e.target.querySelector('#cliente')).value
            const producto = (e.target.producto || e.target.querySelector('#producto')).value
            const cantidad = parseInt(e.target.cantidad || e.target.querySelector('#cantidad').value)

            const pedido = {
              cliente: cliente.trim(),
              producto: producto.trim(),
              cantidad: cantidad || 1,
              estado: 'PENDIENTE',
            }

            crearPedidoKafka(pedido).then(() => {
              fetchPedidos()
              e.target.reset()
            })
          }}
        >
          <div class="field">
            <label for="cliente">Cliente</label>
            <input
              type="text"
              id="cliente"
              name="cliente"
              placeholder="Ej: Ana Torres"
              maxlength="120"
              autocomplete="name"
              required
            />
          </div>
          <div class="field">
            <label for="producto">Producto</label>
            <input
              type="text"
              id="producto"
              name="producto"
              placeholder="Ej: Monitor 27&#0022;"
              maxlength="120"
              autocomplete="off"
              required
            />
          </div>
          <div class="field">
            <label for="cantidad">Cantidad</label>
            <input
              type="number"
              id="cantidad"
              name="cantidad"
              min="1"
              max="9999"
              step="1"
              value="1"
              inputmode="numeric"
              required
            />
          </div>
          <button type="submit" class="btn btn--block">
            Registrar pedido en Kafka
          </button>
        </form>
      </div>

      {/* Sección de lista de pedidos */}
      <div class="card" style={{ marginTop: '2rem' }}>
        <h3>Pedidos registrados</h3>
        {loading && <p>Cargando...</p>}
        {error && <p style={{ color: 'red' }}>{error}</p>}
        {!loading && !error && pedidos.length === 0 && <p>No hay pedidos registrados.</p>}

        {pedidos.length > 0 && (
          <table>
            <caption>Listado de pedidos registrados</caption>
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Cliente</th>
                <th scope="col">Producto</th>
                <th scope="col">Cantidad</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((pedido) => (
                <tr key={pedido.id}>
                  <td>{pedido.id}</td>
                  <td>{pedido.cliente}</td>
                  <td>{pedido.producto}</td>
                  <td>{pedido.cantidad}</td>
                  <td>{pedido.estado}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  )
}