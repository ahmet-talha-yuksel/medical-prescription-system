/*
 * AppRouter.jsx
 *
 * Uygulamanın sayfa yönlendirmelerini merkezi olarak yönetir.
 * Giriş ve kayıt sayfalarına herkese açık erişim sağlar.
 * ProtectedRoute aracılığıyla oturum ve rol kontrolü uygular.
 * Admin, doktor ve eczacı sayfalarına yalnızca ilgili
 * kullanıcı rollerinin erişmesine izin verir.
 * Korumalı sayfalarda ortak DashboardLayout yapısını kullanır.
 * Tanımlanmamış adresleri giriş sayfasına yönlendirir.
 */
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import DashboardLayout from '../components/layout/DashboardLayout.jsx';
import Login from '../pages/auth/Login.jsx';
import Register from '../pages/auth/Register.jsx';
import AdminDashboard from '../pages/admin/AdminDashboard.jsx';
import UserManagement from '../pages/admin/UserManagement.jsx';
import DoctorDashboard from '../pages/doctor/DoctorDashboard.jsx';
import PatientList from '../pages/doctor/PatientList.jsx';
import PrescriptionList from '../pages/doctor/PrescriptionList.jsx';
import CreatePrescription from '../pages/doctor/CreatePrescription.jsx';
import PharmacistDashboard from '../pages/pharmacist/PharmacistDashboard.jsx';
import MedicineInventory from '../pages/pharmacist/MedicineInventory.jsx';
import MedicineForm from '../pages/pharmacist/MedicineForm.jsx';
import PendingPrescriptions from '../pages/pharmacist/PendingPrescriptions.jsx';
import PrescriptionFulfillment from '../pages/pharmacist/PrescriptionFulfillment.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import PrescriptionDetail from '../pages/doctor/PrescriptionDetail.jsx';

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<UserManagement />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={["doctor"]} />}>
            <Route path="/doctor" element={<DoctorDashboard />} />
            <Route path="/doctor/patients" element={<PatientList />} />
            <Route path="/doctor/prescriptions" element={<PrescriptionList />} />
            <Route path="/doctor/prescriptions/create" element={<CreatePrescription />} />
            <Route path="/doctor/prescriptions/:id" element={<PrescriptionDetail />} />
            <Route path="/doctor/prescriptions/:id/edit" element={<CreatePrescription />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={["pharmacist"]} />}>  
            <Route path="/pharmacist" element={<PharmacistDashboard />} />
            <Route path="/pharmacist/fulfillment" element={<PendingPrescriptions />} />
            <Route path="/pharmacist/fulfillment/:id" element={<PrescriptionFulfillment />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={["pharmacist", "admin"]} />}>
            <Route path="/pharmacist/inventory" element={<MedicineInventory />} />
            <Route path="/pharmacist/inventory/new" element={<MedicineForm />} />
            <Route path="/pharmacist/inventory/:id/edit" element={<MedicineForm />} />
          </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
