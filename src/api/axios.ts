import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'
import { logout } from '../store/slices/authSlice'
import { store } from '../store/store'

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

interface RefreshResponse {
  access_token: string
  refresh_token: string
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1'
})

const authEndpointUrls = ['/auth/login', '/auth/register', '/auth/refresh']

const isAuthEndpoint = (url?: string) =>
  authEndpointUrls.some((endpoint) =>
    url?.split('?')[0].endsWith(endpoint),
  )

const clearAuthorizationAndRedirectToLogin = () => {
  store.dispatch(logout())
  localStorage.removeItem('accessToken')
  localStorage.removeItem('refreshToken')
  localStorage.removeItem('user')
  window.location.replace(`${import.meta.env.BASE_URL}#/login`)
}

api.interceptors.request.use((config) => {
  const accessToken = localStorage.getItem('accessToken')

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined
    const status = error.response?.status

    if (status !== 401 || !originalRequest) {
      return Promise.reject(error)
    }

    if (isAuthEndpoint(originalRequest.url)) {
      return Promise.reject(error)
    }

    if (originalRequest._retry) {
      clearAuthorizationAndRedirectToLogin()
      return Promise.reject(error)
    }

    const refreshToken = localStorage.getItem('refreshToken')

    if (!refreshToken) {
      clearAuthorizationAndRedirectToLogin()
      return Promise.reject(error)
    }

    originalRequest._retry = true

    try {
      const response = await axios.post<RefreshResponse>(
        '/auth/refresh',
        { refresh_token: refreshToken },
        {
          baseURL:
            import.meta.env.VITE_API_URL ||
            'http://127.0.0.1:8000/api/v1',
        },
      )
      const { access_token: accessToken, refresh_token: newRefreshToken } =
        response.data

      localStorage.setItem('accessToken', accessToken)
      localStorage.setItem('refreshToken', newRefreshToken)
      originalRequest.headers.Authorization = `Bearer ${accessToken}`

      return api(originalRequest)
    } catch (refreshError) {
      clearAuthorizationAndRedirectToLogin()
      return Promise.reject(refreshError)
    }
  },
)

export default api
