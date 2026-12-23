import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import AppShell from './components/AppShell.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { PageSkeleton } from './components/ui/Skeletons.jsx';

const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx'));
const ProvidersPage = lazy(() => import('./pages/ProvidersPage.jsx'));
const ProviderDetailPage = lazy(() => import('./pages/ProviderDetailPage.jsx'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage.jsx'));

const CustomerBookingsPage = lazy(() => import('./pages/customer/CustomerBookingsPage.jsx'));
const CustomerComplaintsPage = lazy(() => import('./pages/customer/CustomerComplaintsPage.jsx'));
const CustomerProfilePage = lazy(() => import('./pages/customer/CustomerProfilePage.jsx'));

const ProviderDashboardPage = lazy(() => import('./pages/provider/ProviderDashboardPage.jsx'));
const ProviderServicesPage = lazy(() => import('./pages/provider/ProviderServicesPage.jsx'));
const ProviderAvailabilityPage = lazy(() => import('./pages/provider/ProviderAvailabilityPage.jsx'));
const ProviderProfilePage = lazy(() => import('./pages/provider/ProviderProfilePage.jsx'));
const ProviderEarningsPage = lazy(() => import('./pages/provider/ProviderEarningsPage.jsx'));
const ProviderReviewsPage = lazy(() => import('./pages/provider/ProviderReviewsPage.jsx'));

const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx'));
const AdminProvidersPage = lazy(() => import('./pages/admin/AdminProvidersPage.jsx'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage.jsx'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage.jsx'));
const AdminBookingsPage = lazy(() => import('./pages/admin/AdminBookingsPage.jsx'));
const AdminComplaintsPage = lazy(() => import('./pages/admin/AdminComplaintsPage.jsx'));

function RouteView({ children }) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
    </ErrorBoundary>
  );
}

export default function App() {
  const location = useLocation();

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          {/* Public */}
          <Route path="/" element={<RouteView><HomePage /></RouteView>} />
          <Route path="/login" element={<RouteView><LoginPage /></RouteView>} />
          <Route path="/register" element={<RouteView><RegisterPage /></RouteView>} />
          <Route path="/forgot-password" element={<RouteView><ForgotPasswordPage /></RouteView>} />
          <Route path="/providers" element={<RouteView><ProvidersPage /></RouteView>} />
          <Route path="/providers/:id" element={<RouteView><ProviderDetailPage /></RouteView>} />

          {/* Shared Authenticated */}
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <RouteView><NotificationsPage /></RouteView>
              </ProtectedRoute>
            }
          />

          {/* Customer */}
          <Route
            path="/customer/bookings"
            element={
              <ProtectedRoute roles={['CUSTOMER']}>
                <RouteView><CustomerBookingsPage /></RouteView>
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/complaints"
            element={
              <ProtectedRoute roles={['CUSTOMER']}>
                <RouteView><CustomerComplaintsPage /></RouteView>
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/profile"
            element={
              <ProtectedRoute roles={['CUSTOMER']}>
                <RouteView><CustomerProfilePage /></RouteView>
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/notifications"
            element={
              <ProtectedRoute roles={['CUSTOMER']}>
                <RouteView><NotificationsPage /></RouteView>
              </ProtectedRoute>
            }
          />

          {/* Provider */}
          <Route
            path="/provider/dashboard"
            element={
              <ProtectedRoute roles={['PROVIDER']}>
                <RouteView><ProviderDashboardPage /></RouteView>
              </ProtectedRoute>
            }
          />
          <Route
            path="/provider/services"
            element={
              <ProtectedRoute roles={['PROVIDER']}>
                <RouteView><ProviderServicesPage /></RouteView>
              </ProtectedRoute>
            }
          />
          <Route
            path="/provider/availability"
            element={
              <ProtectedRoute roles={['PROVIDER']}>
                <RouteView><ProviderAvailabilityPage /></RouteView>
              </ProtectedRoute>
            }
          />
          <Route
            path="/provider/profile"
            element={
              <ProtectedRoute roles={['PROVIDER']}>
                <RouteView><ProviderProfilePage /></RouteView>
              </ProtectedRoute>
            }
          />
          <Route
            path="/provider/earnings"
            element={
              <ProtectedRoute roles={['PROVIDER']}>
                <RouteView><ProviderEarningsPage /></RouteView>
              </ProtectedRoute>
            }
          />
          <Route
            path="/provider/reviews"
            element={
              <ProtectedRoute roles={['PROVIDER']}>
                <RouteView><ProviderReviewsPage /></RouteView>
              </ProtectedRoute>
            }
          />

          {/* Admin */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['ADMIN']}>
                <RouteView><AdminDashboardPage /></RouteView>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/providers"
            element={
              <ProtectedRoute roles={['ADMIN']}>
                <RouteView><AdminProvidersPage /></RouteView>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <ProtectedRoute roles={['ADMIN']}>
                <RouteView><AdminCategoriesPage /></RouteView>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute roles={['ADMIN']}>
                <RouteView><AdminUsersPage /></RouteView>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/bookings"
            element={
              <ProtectedRoute roles={['ADMIN']}>
                <RouteView><AdminBookingsPage /></RouteView>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/complaints"
            element={
              <ProtectedRoute roles={['ADMIN']}>
                <RouteView><AdminComplaintsPage /></RouteView>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </AppShell>
  );
}
