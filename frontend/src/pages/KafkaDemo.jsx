import { useMsal } from '@azure/msal-react'
import { kafkaApi } from '../api/api'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Toast } from 'react-bootstrap'

export const KafkaDemo = () => {
  const { accounts } = useMsal()
  const navigate = useNavigate()

  const [pedidos, setPedidos] = useState([])
  const [topicos, setTopicos] = useState([])
  const [loadingPedidos, setLoadingPedidos] = useState(true)
  const [loadingTopicos, setLoadingTopicos] = useState(true)
  const [error, setError] = useState(null)
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [toastType, setToastType] = useState('success')
  const [nuevoTopic, setNuevoTopic] = useState('')
  const [topicEliminar, setTopicEliminar] = useState('')

  // Si no hay usuario, redirigir al login
  useEffect(() => {
    if (!accounts[0]) {
      navigate('/login')
    }
  }, [accounts[0], navigate])

  // Cargar pedidos desde el microservicio Kafka (GET /api/pedidos)
  const fetchPedidos = async () => {
    try {
      setLoadingPedidos(true)
      const response = await kafkaApi.get('/pedidos')
      setPedidos(response.data)
      setError(null)
    } catch (err) {
      setError(
        err.response?.status === 401
          ? 'Sin autorización (401): el backend rechazó el token de Microsoft Entra ID'
          : 'Error al cargar los pedidos de Kafka',
      )
      console.error(err)
    } finally {
      setLoadingPedidos(false)
    }
  }

  // Cargar topics desde el microservicio Kafka (GET /api/v2/topicos)
  const fetchTopicos = async () => {
    try {
      setLoadingTopicos(true)
      const response = await kafkaApi.get('/api/v2/topicos')
      setTopicos(response.data)
      setError(null)
    } catch (err) {
      setError(
        err.response?.status === 401
          ? 'Sin autorización (401): el backend rechazó el token de Microsoft Entra ID'
          : 'Error al cargar topics de Kafka',
      )
      console.error(err)
    } finally {
      setLoadingTopicos(false)
    }
  }

  // Enviar pedido al microservicio Kafka (POST /api/pedidos)
  const crearPedidoKafka = async (pedidoData) => {
    try {
      const response = await kafkaApi.post('/pedidos', pedidoData)
      return response.data
    } catch (err) {
      setError(
        err.response?.status === 401
          ? 'Sin autorización (401): el backend rechazó el token de Microsoft Entra ID'
          : 'Error al crear pedido en Kafka',
      )
      console.error(err)
      throw err
    }
  }

  // Crear un nuevo topic Kafka
  const crearTopicKafka = async () => {
    try {
      const response = await kafkaApi.post('/api/v2/topicos', {
        nombre: nuevoTopic,
        replicas: 3,
        minInSyncReplicas: 2
      })
      mostrarToast('Topic creado exitosamente: ' + nuevoTopic, 'success')
      setNuevoTopic('')
      fetchTopicos()
    } catch (err) {
      mostrarToast('Error al crear topic: ' + (err.response?.data?.mensaje || err.message), 'danger')
      console.error(err)
    }
  }

  // Eliminar un topic Kafka
  const eliminarTopicKafka = async () => {
    if (!topicEliminar) {
      mostrarToast('Por favor, seleccione un topic para eliminar', 'error')
      return
    }
    try {
      await kafkaApi.delete(`/api/v2/topicos/${topicEliminar}`)
      mostrarToast('Topic eliminado exitosamente: ' + topicEliminar, 'success')
      setTopicEliminar('')
      fetchTopicos()
    } catch (err) {
      mostrarToast('Error al eliminar topic: ' + (err.response?.data?.mensaje || err.message), 'danger')
      console.error(err)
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

  // Cargar pedidos y topics al iniciar
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    fetchPedidos()
    fetchTopicos()
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  return (
    <section className="py-4">
      <div className="container">
        <h2>Microservicio Kafka - Pedidos</h2>
        <p>Este demo usa Apache Kafka para el procesamiento y persistencia de pedidos.</p>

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
                  placeholder="Ej: Monitor 27&#034;"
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
                  value="1"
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

        {/* Sección de gestión de topics */}
        <div className="card mb-3">
          <h3 className="card-header">Gestionar Topics Kafka</h3>
          <div className="card-body">
            <div className="mb-3">
              <label htmlFor="nuevoTopic" className="form-label">Nombre del nuevo topic</label>
              <input
                type="text"
                id="nuevoTopic"
                name="nuevoTopic"
                placeholder="Ej: pedidos-nuevos"
                maxLength="50"
                value={nuevoTopic}
                onChange={(e) => setNuevoTopic(e.target.value)}
                className="form-control"
                required
              />
              <button
                type="button"
                className="btn btn-secondary ms-2"
                onClick={crearTopicKafka}
                disabled={!nuevoTopic || loadingTopicos}
              >
                {loadingTopicos ? 'Creando...' : 'Crear topic'}
              </button>
            </div>
          </div>
        </div>

        {/* Lista de topics */}
        <div className="card">
          <h3 className="card-header">Topics disponibles</h3>
          <div className="card-body">
            {loadingTopicos && <p>Cargando topics...</p>}
            {error && <p style={{ color: 'red' }}>{error}</p>}
            {!loadingTopicos && topicos.length === 0 && <p>No hay topics registrados.</p>}

            {Array.isArray(topicos) && topicos.length > 0 && (
              <div className="table-responsive">
                <table className="table table-bordered table-striped">
                  <caption>Listado de topics Kafka</caption>
                  <thead>
                    <tr>
                      <th scope="col">Nombre</th>
                      <th scope="col">Particiones</th>
                      <th scope="col">Replicas</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topicos.map((topic) => (
                      <tr key={topic}>
                        <td>{topic}</td>
                        <td>3</td>
                        <td>3</td>
                        <td>
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => setTopicEliminar(topic)}
                            title="Eliminar topic"
                          >
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Selección de topic para eliminar */}
        {topicos.length > 0 && (
          <div className="card mt-3">
            <div className="card-body">
              <h4>Eliminar topic</h4>
              <p>Selecciona un topic de la lista anterior para eliminarlo.</p>
              <div className="mb-2">
                <select
                  className="form-select"
                  value={topicEliminar}
                  onChange={(e) => setTopicEliminar(e.target.value)}
                  disabled={!topicEliminar}
                >
                  <option value="">-- Selecciona un topic --</option>
                  {topicos.map((topic) => (
                    <option key={topic} value={topic}>
                      {topic}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="btn btn-danger"
                onClick={eliminarTopicKafka}
                disabled={!topicEliminar || loadingTopicos}
              >
                {loadingTopicos ? 'Eliminando...' : 'Eliminar topic'}
              </button>
            </div>
          </div>
        )}

        {/* Sección de lista de pedidos */}
        <div className="card">
          <h3 className="card-header">Pedidos registrados</h3>
          <div className="card-body">
            {loadingPedidos && <p>Cargando...</p>}
            {error && <p style={{ color: 'red' }}>{error}</p>}
            {!loadingPedidos && !error && pedidos.length === 0 && <p>No hay pedidos registrados.</p>}

            {Array.isArray(pedidos) && pedidos.length > 0 && (
              <div className="table-responsive">
                <table className="table table-bordered table-hover table-striped">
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
              </div>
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