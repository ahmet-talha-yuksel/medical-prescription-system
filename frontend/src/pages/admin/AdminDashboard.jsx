/*
 * AdminDashboard.jsx
 *
 * Yönetici panelinin ana sayfasını oluşturur.
 * Backend üzerinden sistemdeki kullanıcıları getirir.
 * Kullanıcı sayılarını rollerine göre hesaplar.
 * Kullanıcı yönetimi sayfasına erişim sağlar.
 * Veri yükleme durumunu ve oluşan hataları yönetir.
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import userService from '../../services/userService.js';
import '../../styles/admin.css';

export default function AdminDashboard() {

  // Sistemdeki kullanıcıları tutuyoruz.
  const [users, setUsers] = useState([]);

  // Yükleme durumunu ve hata mesajını tutuyoruz.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Backend üzerinden kullanıcı listesini getiriyoruz.
  async function loadUsers() {

    setLoading(true);
    setError('');

    try {

      const data = await userService.getUsers();
      setUsers(data);

    } catch (error) {

      setError(error.message);

    } finally {

      setLoading(false);
    }
  }

  // Sayfa ilk açıldığında kullanıcıları getiriyoruz.
  useEffect(() => {
    loadUsers();
  }, []);

  // Kullanıcı sayılarını rollerine göre hesaplıyoruz.
  const totalUsers = users.length;

  const adminCount = users.filter(
    (user) => user.role === 'admin'
  ).length;

  const doctorCount = users.filter(
    (user) => user.role === 'doctor'
  ).length;

  const pharmacistCount = users.filter(
    (user) => user.role === 'pharmacist'
  ).length;

  return (
    <section className="admin-page">

      <h1>Admin Dashboard</h1>
      <p>System administration overview.</p>

      {/* Kullanıcılar yüklenirken bilgi mesajı gösteriyoruz. */}
      {loading && <p>Loading users...</p>}

      {/* Veri alınamazsa hata mesajı gösteriyoruz. */}
      {error && (
        <div className="admin-error" role="alert">
          <p>{error}</p>
          <button onClick={loadUsers}>Retry</button>
        </div>
      )}

      {/* Veriler başarıyla alındığında istatistikleri gösteriyoruz. */}
      {!loading && !error && (

        <div className="admin-stats">

          <div className="admin-stat-card">
            <h2>Total Users</h2>
            <p>{totalUsers}</p>
          </div>

          <div className="admin-stat-card">
            <h2>Administrators</h2>
            <p>{adminCount}</p>
          </div>

          <div className="admin-stat-card">
            <h2>Doctors</h2>
            <p>{doctorCount}</p>
          </div>

          <div className="admin-stat-card">
            <h2>Pharmacists</h2>
            <p>{pharmacistCount}</p>
          </div>

        </div>

      )}

      {/* Kullanıcı yönetimi sayfasına bağlantı veriyoruz. */}
      <Link to="/admin/users" className="admin-action">
        Manage Users
      </Link>

    </section>
  );
}