import axios from 'axios'
import { useAuthStore } from '@/store/authStore'
import { findMock } from './mockData'

const MOCK_MODE = import.meta.env.VITE_MOCK === 'true'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 30000,
})

// Request interceptor — attach token
api.interceptors.request.use((config) => {
  // In mock mode, intercept and return fake response immediately
  if (MOCK_MODE) {
    const url = config.url || ''
    const method = config.method || 'get'
    const handler = findMock(method, url)
    if (handler) {
      let body = null
      try { body = JSON.parse(config.data) } catch { body = config.data }
      const data = typeof handler === 'function' ? handler(body) : handler
      config.adapter = () =>
        Promise.resolve({
          data,
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        })
    }
  } else {
    const token = useAuthStore.getState().token
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor — auto refresh on 401 (real mode only)
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (MOCK_MODE) return Promise.reject(err)
    const original = err.config
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true
      const refreshToken = useAuthStore.getState().refreshToken
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${import.meta.env.VITE_API_URL}/auth/refresh`, {
            refresh_token: refreshToken,
          })
          useAuthStore.getState().setToken(data.access_token)
          original.headers.Authorization = `Bearer ${data.access_token}`
          return api(original)
        } catch {
          useAuthStore.getState().logout()
        }
      }
    }
    return Promise.reject(err)
  }
)

export default api
export { MOCK_MODE }
