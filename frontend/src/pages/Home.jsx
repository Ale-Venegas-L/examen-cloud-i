import { useAuth } from 'react-oidc-context'
import { Link } from 'react-router-dom'

export const Home = () => {
  const { user } = useAuth()

  return (
    <section>
      <h2>Bienvenido a la aplicación de pedidos</h2>
      {user ? (
        <p>Hola, {user.profile?.email || user.userId || 'Usuario'}!</p>
      ) : (
        <p>Por favor, inicia sesión para acceder a las funcionalidades.</p>
      )}
      <Link to="/pedidos">Ver mis pedidos</Link>
    </section>
  )
}