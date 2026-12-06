import { useMsal } from '@azure/msal-react';
import { Link, useNavigate } from 'react-router-dom';
import { API_SCOPE, clearAccessToken } from '../auth/msal';

export const Header = () => {
  const { accounts, instance, isLoading, logout } = useMsal();
  const navigate = useNavigate();

  // Función de login usando redirect (alternativa al popup para evitar problemas de cookies SameSite)
  const handleLogin = () => {
    if (instance) {
      instance.loginRedirect({
        scopes: [API_SCOPE],
        prompt: 'select_account',
      }).catch((error) => {
        console.error('Login error:', error);
      });
    }
  };

  if (isLoading) {
    return (
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary">
        <div className="container-fluid">
          <span className="navbar-text">Cargando...</span>
        </div>
      </nav>
    );
  }

  if (accounts.length === 0) {
    return (
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary">
        <div className="container-fluid">
          <button onClick={handleLogin} className="btn btn-outline-light">
            Iniciar sesión
          </button>
        </div>
      </nav>
    );
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary">
      <div className="container-fluid">
        <Link to="/" className="navbar-brand">Inicio</Link>
        <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav me-auto">
            <li className="nav-item">
              <Link to="/" className="nav-link">Inicio</Link>
            </li>
            <li className="nav-item">
              <Link to="/rabbitmq" className="nav-link">RabbitMQ Demo</Link>
            </li>
            <li className="nav-item">
              <Link to="/kafka" className="nav-link">Kafka Demo</Link>
            </li>
          </ul>
          <button
            className="btn btn-outline-light"
            onClick={() => {
              clearAccessToken();
              instance.logoutRedirect({ account: accounts[0], postLogoutRedirectUri: '/' });
            }}
            type="button"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </nav>
  );
};
