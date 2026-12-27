/*
 * Header.jsx
 *
 * Uygulamanın ortak üst navigasyon alanını oluşturur.
 * Oturum durumuna göre navigasyon bağlantılarını gösterir.
 * Kullanıcının rolüne uygun navigasyon bağlantısını gösterir.
 * Kullanıcının oturumunu sonlandırmasını sağlar.
 */
import { Link, useNavigate } from 'react-router';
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
      <Link className="brand" to="/">Medical Prescription System</Link>
      <nav className="header-links" aria-label="Main navigation">
        {!isAuthenticated && <Link to="/login">Login</Link>}
        {!isAuthenticated && <Link to="/register">Register</Link>}
        {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
        {user?.role === 'doctor' && <Link to="/doctor">Doctor</Link>}
        {user?.role === 'pharmacist' && <Link to="/pharmacist">Pharmacist</Link>}
        {isAuthenticated && <button onClick={handleLogout}>Logout</button>}
      </nav>
    </header>
  );
}
