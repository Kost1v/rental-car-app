import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import './index.css'
import App from './App.tsx'
import { store } from './store/store'

const normalizeAppUrl = () => {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`
  const currentHash = window.location.hash
  const currentPath = window.location.pathname

  if (currentPath === base && currentHash) {
    return
  }

  let targetHash = currentHash

  if (!targetHash) {
    if (currentPath.startsWith(base) && currentPath.length > base.length) {
      const subPath = currentPath.slice(base.length).replace(/^\/+/, '')
      targetHash = subPath ? `#/${subPath}` : '#/cars'
    } else if (currentPath !== '/') {
      const subPath = currentPath.replace(/^\/+/, '')
      targetHash = subPath ? `#/${subPath}` : '#/cars'
    } else {
      targetHash = '#/cars'
    }
  }

  if (targetHash && !targetHash.startsWith('#')) {
    targetHash = `#${targetHash.startsWith('/') ? '' : '/'}${targetHash}`
  }

  window.history.replaceState(null, '', `${base}${targetHash}`)
}

normalizeAppUrl()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
