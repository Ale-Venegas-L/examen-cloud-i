import { useMsal } from '@azure/msal-react'
import { kafkaApi } from '../api/api'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Toast } from 'react-bootstrap'

export const KafkaDemo = () => {
  const { accounts } = useMsal()
  const navigate = useNavigate()

  const [pedidos, setPedidos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [toastType, setToastType] = useState('success')

  // Si no hay usuario, redirigir al login
  useEffect(() => {
    if (!accounts[0]) {
      navigate('/login')
    }
  }, [accounts[0], navigate])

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

  // Mostrar toast
  const mostrarToast = (mensaje, tipo) => {
    setToastMessage(mensaje)
    setToastType(tipo)
    setShowToast(true)
    const timeout = setTimeout(() => setShowToast(false), 4200)
    return () => clearTimeout(timeout)
  }

  // Cargar pedidos al iniciar
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    fetchPedidos()
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  return (
    <section className="py-4">
      <div className="container">
        <h2>Microservicio Kafka - Pedidos</h2>
        <p>Este demo usa Apache Kafka para el procesamiento y persistencia de pedidos.</p>

        <div className="mb-3">
          <button
            onClick={fetchPedidos}
            className="btn btn-primary"
            title="Actualizar lista de pedidos"
          >
            Actualizar lista
          </button>
        </div>

        {loading && <p>Cargando...</p>}
        {error && <p style={{ color: 'red' }}>{error}</p>}

        {/* Sección de creación de pedidos */}
        <div className="card mb-3">
          <h3 className="card-header">Crear nuevo pedido</h3>
          <div className="card-body">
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
                  mostrarToast('Pedido registrado en Kafka correctamente', 'success')
                }).catch(() => {
                  mostrarToast('Error al crear pedido en Kafka', 'danger')
                })
              }}
            >
              <div className="mb-3">
                <label htmlFor="cliente" className="form-label">Cliente</label>
                <input
                  type="text"
                  id="cliente"
                  name="cliente"
                  placeholder="Ej: Ana Torres"
                  maxLength="120"
                  autoComplete="name"
                  required
                  className="form-control"
                />
              </div>
              <div className="mb-3">
                <label htmlFor="producto" className="form-label">Producto</label>
                <input
                  type="text"
                  id="producto"
                  name="producto"
                  placeholder="Ej: Monitor 27&#0022;"
                  maxLength="120"
                  autoComplete="off"
                  required
                  className="form-control"
                />
              </div>
              <div className="mb-3">
                <label htmlFor="cantidad" className="form-label">Cantidad</label>
                <input
                  type="number"
                  id="cantidad"
                  name="cantidad"
                  min="1"
                  max="9999"
                  step="1"
                  required
                  className="form-control"
                  inputMode="numeric"
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Registrar pedido en Kafka
              </button>
            </form>
          </div>
        </div>

        {/* Sección de lista de pedidos */}
        <div className="card">
          <h3 className="card-header">Pedidos registrados</h3>
          <div className="card-body">
            {loading && <p>Cargando...</p>}
            {error && <p style={{ color: 'red' }}>{error}</p>}
            {!loading && !error && pedidos.length === 0 && <p>No hay pedidos registrados.</p>}

            {Array.isArray(pedidos) && pedidos.length > 0 && (
              <table className="table table-responsive">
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
                    <tr key={pedido.pedidoId}>
                      <td>{pedido.pedidoId}</td>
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
        </div>

        {/* Toast component */}
        <Toast
          show={showToast}
          onClose={() => setShowToast(false)}
          header={`${toastType === 'success' ? 'Éxito' : 'Error'}!`}
          body={toastMessage}
        />
      </div>
    </section>
  )
}