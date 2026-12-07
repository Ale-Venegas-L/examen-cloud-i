import axios from 'axios'
import { getAccessToken, clearAccessToken } from '../auth/msal'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
})

const kafkaApi = axios.create({
  baseURL: '/api/v2',
  withCredentials: true,
})

export { api, kafkaApi }

// Adjunta el access token de Microsoft Entra ID a todas las llamadas al backend.
const conTokenDeEntra = async (config) => {
  const token = await getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
}

api.interceptors.request.use(conTokenDeEntra, (error) => Promise.reject(error))
kafkaApi.interceptors.request.use(conTokenDeEntra, (error) => Promise.reject(error))

const reaccionarAError = (error) => {
  if (error.response?.status === 401) {
    // Token rechazado por el backend: se descarta para que el siguiente intento pida uno nuevo.
    clearAccessToken()
    console.warn('Token rechazado por el backend (401). Se volverá a solicitar el access token.')
  }
  return Promise.reject(error)
}

api.interceptors.response.use((response) => response, reaccionarAError)
kafkaApi.interceptors.response.use((response) => response, reaccionarAError)

export default api
