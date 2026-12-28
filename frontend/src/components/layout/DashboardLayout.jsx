/*
 * DashboardLayout.jsx
 * Ortak panel düzenini ve rol bazlı navigasyonu yönetir.
 */
import { Outlet } from 'react-router';
import { ClipboardCheck, ClipboardList, LayoutDashboard, Package, Users, UsersRound } from 'lucide-react';
import Header from '../common/Header.jsx';
import Sidebar from '../common/Sidebar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const navigationItems = [
  { path: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/admin/users', label: 'User management', icon: UsersRound },
  { path: '/doctor', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/doctor/patients', label: 'Patients', icon: Users },
  { path: '/doctor/prescriptions', label: 'Prescriptions', icon: ClipboardList },
  { path: '/pharmacist', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/pharmacist/inventory', label: 'Medicine inventory', icon: Package },
  { path: '/pharmacist/fulfillment', label: 'Prescription fulfillment', icon: ClipboardCheck },
];

export default function DashboardLayout() {
  const { user } = useAuth();

  // Kullanıcının rolüne göre menüyü filtrele.
  const filteredItems = navigationItems.filter(
    (item) =>
      item.path.split('/')[1] === user.role ||
      (user.role === 'admin' && item.path === '/pharmacist/inventory')
  );
  return (
    <>
      <Header />
      <div className="dashboard-layout">
        <Sidebar items={filteredItems} />
        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </>
  );
}
