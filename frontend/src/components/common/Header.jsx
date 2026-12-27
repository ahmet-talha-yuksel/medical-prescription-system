/*
 * Header.jsx
 *
 * Uygulamanın ortak üst navigasyon alanını oluşturur.
 * Oturum durumuna göre navigasyon bağlantılarını gösterir.
 * Kullanıcının rolüne uygun navigasyon bağlantısını gösterir.
 * Kullanıcının oturumunu sonlandırmasını sağlar.
 */

import { Link, useNavigate } from 'react-router';
import { Pill, UserCircle, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Header() {

  // Giriş yapan kullanıcının bilgilerini alıyoruz.
  const { user, isAuthenticated, logout } = useAuth();

  const navigate = useNavigate();

  // Kullanıcının oturumunu kapatıp giriş sayfasına yönlendiriyoruz.
  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="header">

      {/* Uygulamanın logosu ve adı. */}
      <Link className="brand" to="/">
        <Pill size={28} />

        <div className="brand-text">
          <strong>Medical Prescription</strong>
          <span>Management System</span>
        </div>
      </Link>

      <nav className="header-links" aria-label="Main navigation">

        {!isAuthenticated && <Link to="/login">Login</Link>}
        {!isAuthenticated && <Link to="/register">Register</Link>}

        {/* Kullanıcının rolüne uygun panel bağlantısı. */}
        {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
        {user?.role === 'doctor' && <Link to="/doctor">Doctor</Link>}
        {user?.role === 'pharmacist' && <Link to="/pharmacist">Pharmacist</Link>}

        {/* Giriş yapan kullanıcının hesap bilgileri. */}
        {isAuthenticated && (
          <div className="header-user">
            <UserCircle size={32} />

            <div className="header-user-info">
              <strong>{user?.name}</strong>
              <span>{user?.role}</span>
            </div>
          </div>
        )}

        {isAuthenticated && (
          <button
            className="header-logout"
            type="button"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            Logout
          </button>
        )}

      </nav>

    </header>
  );
}