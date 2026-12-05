import { useAuth } from 'react-oidc-context'
import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'

export const Pedidos = () => {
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

  // Cargar pedidos desde el microservicio RabbitMQ
  const fetchPedidosRabbit = async () => {
    try {
      setLoading(true)
      // Usamos la API de RabbitMQ en puerto 8080
      const response = await fetch('http://localhost:8080/api/v1/pedidos', {
        credentials: 'include',
        headers: {
          'Accept': 'application/json',
        },
      })
      if (!response.ok) {
        throw new Error('Error al cargar pedidos de RabbitMQ')
      }
      const data = await response.json()
      setPedidos(data)
    } catch (err) {
      setError('Error al cargar los pedidos de RabbitMQ')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Enviar pedido al microservicio RabbitMQ (POST /api/v1/pedidos)
  const enviarPedidoRabbit = async (pedidoData) => {
    try {
      const response = await fetch('http://localhost:8080/api/v1/pedidos', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(pedidoData),
      })
      if (!response.ok) {
        throw new Error('Error al enviar el pedido a RabbitMQ')
      }
      await response.json()
      mostrarToast('Pedido enviado a RabbitMQ correctamente', 'exito')
      fetchPedidosRabbit()
    } catch (err) {
      setError('Error al enviar pedido a RabbitMQ')
      console.error(err)
    }
  }

  // Mostrar toast
  const mostrarToast = (mensaje, tipo) => {
    const toast = document.createElement('div')
    toast.className = `toast toast--${tipo}`
    toast.textContent = mensaje
    document.getElementById('toasts')?.appendChild(toast)
    setTimeout(() => toast.remove(), 4200)
  }

  // Si no hay usuario, redirigir al login
  useEffect(() => {
    if (!user) {
      navigate('/login')
    }
  }, [user, navigate])

  // Cargar pedidos al iniciar
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    fetchPedidosRabbit()
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  return (
    <section>
      <h2>Microservicio RabbitMQ - Pedidos</h2>
      <p>Este demo usa RabbitMQ para el procesamiento y cola de pedidos.</p>
      
      <div style={{ marginBottom: '1.5rem', backgroundColor: '#e6e6fa', padding: '1rem', borderRadius: '8px' }}>
        <p><strong>Cola:</strong> pedidos.cola</p>
        <p><strong>Microservicio:</strong> RabbitMQ en puerto 8080</p>
      </div>
      
      <button
        onClick={fetchPedidosRabbit}
        style={{ marginBottom: '1rem' }}
        title="Actualizar lista de pedidos"
      >
        Actualizar lista
      </button>
      
      {loading && <p>Cargando...</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {!loading && !error && pedidos.length === 0 && <p>No hay pedidos registrados.</p>}
      
      {/* Formulario para enviar pedido a RabbitMQ */}
      <div class="card" style={{ marginTop: '1.5rem' }}>
        <h3>Enviar nuevo pedido a RabbitMQ</h3>
        <form
          id="form-rabbitmq"
          onSubmit={(e) => {
            e.preventDefault()
            const cliente = (e.target.cliente || e.target.querySelector('#cliente')).value
            const producto = (e.target.producto || e.target.querySelector('#producto')).value
            
            if (!cliente || !producto) {
              mostrarToast('El cliente y el producto son obligatorios', 'error')
              return
            }
            
            const pedido = {
              cliente: cliente.trim(),
              producto: producto.trim(),
              cantidad: 1,
              estado: 'PENDIENTE',
            }
            
            enviarPedidoRabbit(pedido)
            e.target.reset()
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
              placeholder="Ej: Monitor 27&#034;"
              maxlength="120"
              autocomplete="off"
              required
            />
          </div>
          <button type="submit" class="btn btn--block">
            Enviar a RabbitMQ
          </button>
        </form>
      </div>

      <ul>
        {pedidos.map((pedido) => (
          <li key={pedido.id}>
            Pedido #{pedido.id} - Total: ${pedido.total}
            <br />
            Estado: {pedido.estado}
            <br />
            <small>
              <Link to={`/pedidos/${pedido.id}`}>Detalles</Link>
            </small>
          </li>
        ))}
      </ul>
      <p class="muted">Los pedidos se publican en la cola RabbitMQ "pedidos.cola"</p>
    </section>
  )
}