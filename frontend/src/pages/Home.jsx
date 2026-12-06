import { useMsal } from '@azure/msal-react'
import { Link } from 'react-router-dom'

export const Home = () => {
  const { accounts } = useMsal()

  return (
    <section>
      <h2>Bienvenido a la aplicación de pedidos</h2>
      {accounts[0] ? (
        <p>Hola, {accounts[0].profile?.email || 'Usuario'}!</p>
      ) : (
        <p>Por favor, inicia sesión para acceder a las funcionalidades.</p>
      )}
      <Link to="/rabbitmq">Ver pedidos RabbitMQ</Link>
    </section>
  )
}