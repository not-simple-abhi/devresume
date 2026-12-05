import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// Layouts
import RootLayout    from '@/layouts/RootLayout'
import AuthLayout    from '@/layouts/AuthLayout'

// Guards
import ProtectedRoute  from '@/components/layout/ProtectedRoute'
import PublicOnlyRoute from '@/components/layout/PublicOnlyRoute'

// Pages
import LandingPage    from '@/pages/LandingPage'
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'))
const SignupPage = lazy(() => import('@/pages/auth/SignupPage'))
const UploadPage = lazy(() => import('@/pages/UploadPage'))
const AnalysisShell = lazy(() => import('@/pages/analysis/AnalysisShell'))
const DashboardPage = lazy(() => import('@/pages/DashboardPage'))
const ComparePage = lazy(() => import('@/pages/ComparePage'))
const CompanyPage = lazy(() => import('@/pages/CompanyPage'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<p className="site-width work-page" role="status">Loading…</p>}>
          <Routes>
            {/* Public routes with Navbar */}
            <Route element={<RootLayout />}>
              <Route index element={<LandingPage />} />
              <Route path="analyze" element={<UploadPage />} />
              <Route path="company" element={<CompanyPage />} />

              {/* Auth pages — redirect to /dashboard if already logged in */}
              <Route element={<PublicOnlyRoute />}>
                <Route element={<AuthLayout />}>
                  <Route path="login"  element={<LoginPage />} />
                  <Route path="signup" element={<SignupPage />} />
                </Route>
              </Route>

              {/* Protected routes */}
              <Route element={<ProtectedRoute />}>
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="compare"   element={<ComparePage />} />
              </Route>
            </Route>

            {/* Analysis shell — full-height, no outer navbar (AnalysisLayout has its own sidebar/topbar) */}
            <Route path="analysis" element={<AnalysisShell />} />

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
