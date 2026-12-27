/*
 * UserManagement.jsx
 *
 * Yöneticiye sistemdeki kullanıcıları yönetme imkanı sağlar.
 * Kullanıcıları backend üzerinden getirir ve listeler.
 * Kullanıcı rollerinin değiştirilmesini sağlar.
 * Kullanıcı hesaplarını etkinleştirir veya devre dışı bırakır.
 * Kullanıcıların onay alınarak silinmesini sağlar.
 * Yöneticinin kendi hesabını değiştirmesini veya silmesini engeller.
 * İşlem sonuçlarını ve hata mesajlarını kullanıcıya gösterir.
 */

import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import userService from '../../services/userService.js';
import '../../styles/admin.css';

export default function UserManagement() {

  // Sistemdeki kullanıcıları tutuyoruz.
  const [users, setUsers] = useState([]);

  // Yükleme durumunu ve işlem mesajlarını tutuyoruz.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Üzerinde işlem yapılan kullanıcının ID'sini tutuyoruz.
  const [processingId, setProcessingId] = useState(null);

  // Giriş yapan yöneticinin bilgilerini alıyoruz.
  const { user: currentUser } = useAuth();

  // Backend üzerinden bütün kullanıcıları getiriyoruz.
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

  // Sayfa ilk açıldığında kullanıcı listesini getiriyoruz.
  useEffect(() => {
    loadUsers();
  }, []);

  // Kullanıcının rolünü güncelliyoruz.
  async function handleRoleChange(id, role) {

    // Yöneticinin kendi rolünü değiştirmesini engelliyoruz.
    if (id === currentUser.id) {
      return;
    }

    setError('');
    setSuccess('');
    setProcessingId(id);

    try {

      // Yeni rolü backend'e gönderiyoruz.
      await userService.updateUserRole(id, role);

      // Kullanıcı listesindeki ilgili kullanıcının rolünü güncelliyoruz.
      setUsers((previousUsers) =>
        previousUsers.map((user) =>
          user.id === id ? { ...user, role } : user
        )
      );

      setSuccess('User role updated successfully.');

    } catch (error) {

      setError(error.message);

    } finally {

      setProcessingId(null);
    }
  }

  // Kullanıcı hesabını etkinleştirir veya devre dışı bırakır.
  async function handleStatusChange(id, isActive) {

    if (id === currentUser.id) {
      return;
    }

    setError('');
    setSuccess('');
    setProcessingId(id);

    try {

      const updatedUser = await userService.updateUserStatus(id, isActive);

      // Güncellenen kullanıcıyı listeye yerleştiriyoruz.
      setUsers(previousUsers =>
        previousUsers.map(user =>
          user.id === id ? updatedUser : user
        )
      );

      setSuccess('Account status updated successfully.');

    } catch (error) {

      setError(error.message);

    } finally {

      setProcessingId(null);
    }
  }

  // Kullanıcıyı sistemden siliyoruz.
  async function handleDelete(id, name) {

    // Yöneticinin kendi hesabını silmesini engelliyoruz.
    if (id === currentUser.id) {
      return;
    }

    // Silme işleminden önce kullanıcıdan onay alıyoruz.
    const confirmed = window.confirm(
      `Are you sure you want to delete ${name}?`
    );

    if (!confirmed) {
      return;
    }

    setError('');
    setSuccess('');
    setProcessingId(id);

    try {

      // Kullanıcıyı backend üzerinden siliyoruz.
      await userService.deleteUser(id);

      // Silinen kullanıcıyı mevcut listeden çıkarıyoruz.
      setUsers((previousUsers) =>
        previousUsers.filter((user) => user.id !== id)
      );

      setSuccess('User deleted successfully.');

    } catch (error) {

      setError(error.message);

    } finally {

      setProcessingId(null);
    }
  }

  return (
    <section className="admin-page">

      <h1>User Management</h1>
      <p>Manage system users, roles and account status.</p>

      {/* İşlem sırasında oluşan hataları gösteriyoruz. */}
      {error && (
        <div className="admin-error" role="alert">
          {error}
        </div>
      )}

      {/* Başarılı işlemlerin sonucunu gösteriyoruz. */}
      {success && (
        <div className="admin-success" role="status">
          {success}
        </div>
      )}

      {/* Kullanıcı listesini yeniden yükleme butonu. */}
      <button
        onClick={loadUsers}
        disabled={loading || processingId !== null}
      >
        Refresh Users
      </button>

      {/* Kullanıcılar yüklenirken bilgi mesajı gösteriyoruz. */}
      {loading && <p>Loading users...</p>}

      {/* Sistemde kullanıcı bulunmadığında bilgi veriyoruz. */}
      {!loading && users.length === 0 && !error && (
        <p>No users found.</p>
      )}

      {/* Kullanıcı bilgilerini tablo içerisinde gösteriyoruz. */}
      {!loading && users.length > 0 && (

        <div className="admin-table-wrapper">

          <table className="admin-table">

            <thead>
              <tr>
                <th>ID</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created At</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {users.map((user) => (

                <tr key={user.id}>

                  <td>{user.id}</td>

                  <td>
                    {user.name}

                    {/* Giriş yapan yöneticinin hesabını belirtiyoruz. */}
                    {user.id === currentUser.id && ' (You)'}
                  </td>

                  <td>{user.email}</td>

                  <td>

                    {/* Kullanıcının rolünü değiştirme menüsü. */}
                    <select
                      value={user.role}
                      aria-label={`Role of ${user.name}`}
                      disabled={
                        user.id === currentUser.id ||
                        processingId !== null
                      }
                      onChange={(e) =>
                        handleRoleChange(user.id, e.target.value)
                      }
                    >
                      <option value="admin">Admin</option>
                      <option value="doctor">Doctor</option>
                      <option value="pharmacist">Pharmacist</option>
                    </select>

                  </td>

                  {/* Kullanıcının hesap durumunu gösteriyoruz. */}
                  <td>
                    <span className={
                      user.is_active ? 'status-active' : 'status-inactive'
                    }>
                      {user.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>

                  <td>
                    {new Date(user.created_at).toLocaleDateString('en-GB')}
                  </td>

                  <td>

                    {/* Hesabı etkinleştirme veya devre dışı bırakma butonu. */}
                    <button
                      className="admin-status-button"
                      disabled={
                        user.id === currentUser.id ||
                        processingId !== null
                      }
                      onClick={() =>
                        handleStatusChange(user.id, !user.is_active)
                      }
                    >
                      {user.is_active ? 'Disable' : 'Enable'}
                    </button>

                    {/* Kullanıcının silinmesini sağlayan buton. */}
                    <button
                      className="admin-delete-button"
                      disabled={
                        user.id === currentUser.id ||
                        processingId !== null
                      }
                      onClick={() =>
                        handleDelete(user.id, user.name)
                      }
                    >
                      {processingId === user.id
                        ? 'Processing...'
                        : 'Delete'}
                    </button>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      )}

    </section>
  );
}