import { useMsal } from '@azure/msal-react'
import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Toast } from 'react-bootstrap'
import { getAccessToken } from '../auth/msal'

export const Pedidos = () => {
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

  // Cargar pedidos desde el microservicio RabbitMQ
  const fetchPedidosRabbit = async () => {
    try {
      setLoading(true)
      // Usamos la API de RabbitMQ en puerto 8080
      const token = await getAccessToken()
      const response = await fetch('http://localhost:8080/api/v1/pedidos', {
        credentials: 'include',
        headers: {
          'Accept': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      })
      if (response.status === 401) {
        setError('Sin autorización (401): el backend rechazó el token de Microsoft Entra ID')
        return
      }
      if (!response.ok) {
        throw new Error('Error al cargar pedidos de RabbitMQ')
      }
      const data = await response.json()
      setPedidos(data)
      setError(null)
    } catch (err) {
      setError('Error al cargar pedidos de RabbitMQ')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Enviar pedido al microservicio RabbitMQ (POST /api/v1/pedidos)
  const enviarPedidoRabbit = async (pedidoData) => {
    try {
      const token = await getAccessToken()
      const response = await fetch('http://localhost:8080/api/v1/pedidos', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          cliente: pedidoData.cliente,
          producto: pedidoData.producto,
          cantidad: pedidoData.cantidad,
          estado: pedidoData.estado,
        }),
      })
      if (response.status === 401) {
        mostrarToast('Sin autorización (401): el backend rechazó el token de Microsoft Entra ID', 'danger')
        return
      }
      if (!response.ok) {
        throw new Error('Error al enviar el pedido a RabbitMQ')
      }
      await response.json()
      mostrarToast('Pedido enviado a RabbitMQ correctamente', 'success')
      fetchPedidosRabbit()
    } catch (err) {
      mostrarToast('Error al enviar pedido a RabbitMQ', 'danger')
      console.error(err)
    }
  }

  // Mostrar toast
  const mostrarToast = (mensaje, tipo) => {
    setToastMessage(mensaje)
    setToastType(tipo)
    setShowToast(true)
    // Auto-dismiss after 4.2 seconds
    const timeout = setTimeout(() => setShowToast(false), 4200)
    return () => clearTimeout(timeout)
  }

  // Cargar pedidos al iniciar
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    fetchPedidosRabbit()
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  return (
    <section className="py-4">
      <div className="container">
        <h2>Microservicio RabbitMQ - Pedidos</h2>
        <p>Este demo usa RabbitMQ para el procesamiento y cola de pedidos.</p>
        
        <div className="alert alert-info mb-3" role="alert">
          <strong>Cola:</strong> pedidos.cola <strong>Microservicio:</strong> RabbitMQ en puerto 8080
        </div>
        
        <div className="mb-3">
          <button
            onClick={fetchPedidosRabbit}
            className="btn btn-primary"
            title="Actualizar lista de pedidos"
          >
            Actualizar lista
          </button>
        </div>
        
        {loading && <p>Cargando...</p>}
        {error && <p style={{ color: 'red' }}>{error}</p>}
        {!loading && !error && pedidos.length === 0 && <p>No hay pedidos registrados.</p>}
        
        {/* Formulario para enviar pedido a RabbitMQ */}
        {true ? (
          <div className="card mb-3">
            <h3 className="card-header">Enviar nuevo pedido a RabbitMQ</h3>
            <div className="card-body">
              <form
                id="form-rabbitmq"
                onSubmit={(e) => {
                  e.preventDefault()
                  const cliente = (e.target.cliente || e.target.querySelector('#cliente')).value
                  const producto = (e.target.producto || e.target.querySelector('#producto')).value
                  const cantidad = (e.target.cantidad || e.target.querySelector('#cantidad')).value
                  
                  if (!cliente || !producto || !cantidad) {
                    mostrarToast('El cliente, el producto y la cantidad son obligatorios', 'error')
                    return
                  }
                  
                  const pedido = {
                    cliente: cliente.trim(),
                    producto: producto.trim(),
                    cantidad: parseInt(cantidad, 10) || 1,
                    estado: 'PENDIENTE',
                  }
                  
                  enviarPedidoRabbit(pedido)
                  e.target.reset()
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
                    value="1"
                    className="form-control"
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Enviar a RabbitMQ
                </button>
              </form>
            </div>
          </div>
        ) : null}
        
        <ul className="list-group mb-3">
          {pedidos.map((pedido) => (
            <li key={pedido.pedidoId} className="list-group-item">
              Pedido #{pedido.pedidoId} - {pedido.cliente} ({pedido.producto}) x{pedido.cantidad}
              <br />
              Estado: {pedido.estado}
            </li>
          ))}
        </ul>
        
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