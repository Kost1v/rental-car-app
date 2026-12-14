import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import PublicRoute from './components/PublicRoute'
import ProtectedRoute from './components/ProtectedRoute'
const Assistant = lazy(() => import('./pages/Assistant'))
const Bookings = lazy(() => import('./pages/Bookings'))
const CarDetails = lazy(() => import('./pages/CarDetails'))
import Catalog from './pages/Catalog'
const Checkout = lazy(() => import('./pages/Checkout'))
const Favorites = lazy(() => import('./pages/Favorites'))
import Login from './pages/Login'
const Profile = lazy(() => import('./pages/Profile'))
import Register from './pages/Register'

function App() {
  return (
    <HashRouter>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Navigate to="/cars" replace />} />
            <Route element={<PublicRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>
            <Route path="/cars" element={<Catalog />} />
            <Route path="/cars/:id" element={<CarDetails />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/favorites" element={<Favorites />} />
              <Route path="/bookings" element={<Bookings />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/assistant" element={<Assistant />} />
              <Route path="/checkout" element={<Checkout />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/cars" replace />} />
        </Routes>
      </Suspense>
    </HashRouter>
  )
}

function PageLoading() {
  return (
    <div aria-live="polite" className="flex min-h-[50vh] items-center justify-center">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm font-semibold text-slate-600 shadow-sm">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
        Завантаження сторінки...
      </div>
    </div>
  )
}

export default App
