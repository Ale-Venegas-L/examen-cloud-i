import { useAuth } from 'react-oidc-context'
import { NavLink } from 'react-router-dom'

export const Header = () => {
  const { user, isLoading, signoutRedirect } = useAuth()

  if (isLoading) {
    return <nav>Cargando...</nav>
  }

  return (
    <nav style={{ display: 'flex', gap: '1rem', padding: '1rem' }}>
      <NavLink to="/">Inicio</NavLink>
      {user ? (
        <>
          <NavLink to="/pedidos">Mis Pedidos</NavLink>
          <NavLink to="/kafka">Kafka Demo</NavLink>
          <button
            style={{ marginLeft: '1rem' }}
            onClick={signoutRedirect}
            type="button"
          >
            Cerrar sesión
          </button>
        </>
      ) : (
        <NavLink to="/login">Iniciar sesión</NavLink>
      )}
    </nav>
  )
}