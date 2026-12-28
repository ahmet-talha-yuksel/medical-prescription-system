/*
 * AdminDashboard.jsx
 *
 * Yöneticiye kullanıcı, ilaç ve reçete istatistiklerini gösterir.
 * Sistem genelindeki düşük stok eşiğinin değiştirilmesini sağlar.
 * Sistemde gerçekleştirilen son yönetim işlemlerini listeler.
 * Kullanıcı yönetimi sayfasına erişim sunar.
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { RefreshCw, ShieldCheck, Users } from 'lucide-react';
import PageTitle from '../../components/doctor/PageTitle.jsx';
import adminService from '../../services/adminService.js';
import '../../styles/admin.css';

export default function AdminDashboard() {

  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [threshold, setThreshold] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Backend üzerinden sistem istatistiklerini ve işlem kayıtlarını getirir.
  async function loadDashboard() {

    setLoading(true);
    setError('');

    try {

      const [data, auditLogs] = await Promise.all([
        adminService.getDashboardStats(),
        adminService.getAuditLogs()
      ]);

      setLogs(auditLogs);
      setStats(data);
      setThreshold(String(data.low_stock_threshold));

    } catch (error) {

      setError(error.message);

    } finally {

      setLoading(false);
    }
  }

  // Sayfa açıldığında istatistikleri yükler.
  useEffect(() => {
    loadDashboard();
  }, []);

  // Düşük stok eşiğini günceller.
  async function handleSaveSettings(event) {

    event.preventDefault();

    setError('');
    setSuccess('');
    setSaving(true);

    try {

      await adminService.updateSettings(Number(threshold));

      // Yeni eşik değerine göre istatistikleri yeniden yükler.
      await loadDashboard();

      setSuccess('Settings updated successfully.');

    } catch (error) {

      setError(error.message);

    } finally {

      setSaving(false);
    }
  }

  // İşlem kodlarını kullanıcıya okunabilir şekilde gösterir.
  const actionLabels = {
    USER_ROLE_UPDATED: 'User Role Updated',
    USER_DELETED: 'User Deleted',
    USER_ENABLED: 'Account Enabled',
    USER_DISABLED: 'Account Disabled',
    SETTINGS_UPDATED: 'Settings Updated'
  };

  return (
    <section className="admin-page role-dashboard">

      <PageTitle
        icon={ShieldCheck}
        title="Admin Dashboard"
        subtitle="Monitor users, prescriptions, and inventory."
      >
        <div className="dashboard-actions">
          <button className="dashboard-refresh" type="button" onClick={loadDashboard} disabled={loading || saving}>
            <RefreshCw size={16} aria-hidden="true" />
            Refresh
          </button>
          <Link className="admin-action" to="/admin/users">
            <Users size={16} aria-hidden="true" />
            Manage users
          </Link>
        </div>
      </PageTitle>

      {error && (
        <div className="admin-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="admin-success" role="status">
          {success}
        </div>
      )}

      {loading && <p>Loading dashboard...</p>}

      {!loading && stats && (
        <>

          <h2>User Statistics</h2>

          <div className="admin-stats">

            <div className="admin-stat-card">
              <h2>Total Users</h2>
              <p>{stats.total_users}</p>
            </div>

            <div className="admin-stat-card">
              <h2>Administrators</h2>
              <p>{stats.admins}</p>
            </div>

            <div className="admin-stat-card">
              <h2>Doctors</h2>
              <p>{stats.doctors}</p>
            </div>

            <div className="admin-stat-card">
              <h2>Pharmacists</h2>
              <p>{stats.pharmacists}</p>
            </div>

            <div className="admin-stat-card">
              <h2>Active Users</h2>
              <p>{stats.active_users}</p>
            </div>

            <div className="admin-stat-card">
              <h2>Inactive Users</h2>
              <p>{stats.inactive_users}</p>
            </div>

          </div>

          <h2>Medicine Statistics</h2>

          <div className="admin-stats">

            <div className="admin-stat-card">
              <h2>Total Medicines</h2>
              <p>{stats.total_medicines}</p>
            </div>

            <div className="admin-stat-card">
              <h2>Low Stock Medicines</h2>
              <p>{stats.low_stock_medicines}</p>
            </div>

            <div className="admin-stat-card">
              <h2>Out of Stock</h2>
              <p>{stats.out_of_stock_medicines}</p>
            </div>

          </div>

          <h2>Prescription Statistics</h2>

          <div className="admin-stats">

            <div className="admin-stat-card">
              <h2>Total Prescriptions</h2>
              <p>{stats.total_prescriptions}</p>
            </div>

            <div className="admin-stat-card">
              <h2>Draft</h2>
              <p>{stats.draft_prescriptions}</p>
            </div>

            <div className="admin-stat-card">
              <h2>Pending</h2>
              <p>{stats.pending_prescriptions}</p>
            </div>

            <div className="admin-stat-card">
              <h2>Approved</h2>
              <p>{stats.approved_prescriptions}</p>
            </div>

            <div className="admin-stat-card">
              <h2>Filled</h2>
              <p>{stats.filled_prescriptions}</p>
            </div>

            <div className="admin-stat-card">
              <h2>Cancelled</h2>
              <p>{stats.cancelled_prescriptions}</p>
            </div>

          </div>

          <h2>System Settings</h2>

          <form
            className="admin-settings-form"
            onSubmit={handleSaveSettings}
          >

            <label htmlFor="low-stock-threshold">
              Low Stock Threshold
            </label>

            <input
              id="low-stock-threshold"
              type="number"
              min="0"
              max="1000000"
              step="1"
              required
              value={threshold}
              onChange={(event) =>
                setThreshold(event.target.value)
              }
              disabled={saving}
            />

            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </button>

          </form>

          {/* Sistemde gerçekleştirilen son yönetim işlemleri. */}
          <h2>Recent Activities</h2>

          {logs.length === 0 ? (

            <p>No activities recorded yet.</p>

          ) : (

            <div className="admin-table-wrapper">

              <table className="admin-table">

                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Performed By</th>
                    <th>Action</th>
                    <th>Details</th>
                  </tr>
                </thead>

                <tbody>

                  {logs.map((log) => (

                    <tr key={log.id}>

                      <td>
                        {new Date(log.created_at).toLocaleString('en-GB')}
                      </td>

                      <td>
                        {log.user_name ?? 'Deleted User'}
                      </td>

                      <td>
                        {actionLabels[log.action] ?? log.action}
                      </td>

                      <td>{log.details}</td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}
        </>
      )}

    </section>
  );
}