import axios from 'axios'

// Create axios instance with base URL pointing to your backend
// Se puede configurar por entorno: 'rabbitmq' o 'kafka'
const api = axios.create({
  baseURL: 'http://localhost:8080/api', // Puerto del microservicio RabbitMQ
  withCredentials: true,
})

// Instancia para el microservicio Kafka (puerta 8082)
const kafkaApi = axios.create({
  baseURL: 'http://localhost:8082/api/v2', // Puerto del microservicio Kafka
  withCredentials: true,
})

export { api, kafkaApi }

// Request interceptor to add JWT to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('jwt_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Optional: response interceptor to handle token refresh or auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token inválido o expirado - puede redirigir al login
      console.warn('Token expirado o no autorizado')
    }
    return Promise.reject(error)
  }
)

export default api