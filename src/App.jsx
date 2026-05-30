import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { useAuth } from './context/useAuth.js'
import { ProtectedRoute } from './components/auth/ProtectedRoute.jsx'
import { Navbar } from './components/shared/Navbar.jsx'
import { LoadingSpinner } from './components/shared/LoadingSpinner.jsx'
import { ChatPage } from './pages/ChatPage.jsx'
import { LoginPage } from './pages/LoginPage.jsx'
import { ChangePasswordPage } from './pages/ChangePasswordPage.jsx'
import { AdminDashboard } from './pages/admin/AdminDashboard.jsx'
import { EmployeesPage } from './pages/admin/EmployeesPage.jsx'
import { IngestPage } from './pages/admin/IngestPage.jsx'
import { RegisterPage } from './pages/admin/RegisterPage.jsx'

function AppLayout() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top,_rgba(79,70,229,0.16),_transparent_36%),radial-gradient(circle_at_bottom_right,_rgba(14,165,233,0.08),_transparent_28%)]" />
      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 pb-8 pt-4 lg:px-8">
        <Navbar />
        <main className="flex-1 min-h-0 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function HomeRedirect() {
  const { isAuthenticated, isLoading, user } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner label="Loading session" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (user?.force_password_change) {
    return <Navigate to="/change-password" replace />
  }

  return <Navigate to="/chat" replace />
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/change-password"
            element={
              <ProtectedRoute>
                <ChangePasswordPage />
              </ProtectedRoute>
            }
          />
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireHrAdmin>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/employees"
              element={
                <ProtectedRoute requireHrAdmin>
                  <EmployeesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/register"
              element={
                <ProtectedRoute requireHrAdmin>
                  <RegisterPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/ingest"
              element={
                <ProtectedRoute requireAdmin>
                  <IngestPage />
                </ProtectedRoute>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/chat" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
