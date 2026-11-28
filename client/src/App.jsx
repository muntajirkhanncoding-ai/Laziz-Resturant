import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/authStore';
import Layout from './components/layout/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import FloorPlan from './pages/FloorPlan';
import Reservations from './pages/Reservations';
import Orders from './pages/Orders';
import MenuPage from './pages/MenuPage';
import Customers from './pages/Customers';
import Reports from './pages/Reports';
import Staff from './pages/Staff';
import SettingsPage from './pages/SettingsPage';

function Protected({ children }) {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function RoleGate({ roles, children }) {
  const user = useAuthStore((s) => s.user);
  if (!user || !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { borderRadius: '12px', background: '#0c1f1a', color: '#fff', fontSize: '14px' },
          success: { iconTheme: { primary: '#34d399', secondary: '#0c1f1a' } },
        }}
      />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          element={
            <Protected>
              <Layout />
            </Protected>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="floor" element={<FloorPlan />} />
          <Route path="reservations" element={<Reservations />} />
          <Route path="orders" element={<Orders />} />
          <Route path="menu" element={<MenuPage />} />
          <Route path="customers" element={<Customers />} />
          <Route
            path="reports"
            element={
              <RoleGate roles={['admin', 'manager']}>
                <Reports />
              </RoleGate>
            }
          />
          <Route
            path="staff"
            element={
              <RoleGate roles={['admin']}>
                <Staff />
              </RoleGate>
            }
          />
          <Route
            path="settings"
            element={
              <RoleGate roles={['admin', 'manager']}>
                <SettingsPage />
              </RoleGate>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
