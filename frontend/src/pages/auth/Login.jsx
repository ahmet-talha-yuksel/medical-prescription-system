/*
 * Login.jsx
 *
 * Kullanıcının sisteme giriş yapmasını sağlar.
 * E-posta ve şifre bilgilerini AuthContext'e iletir.
 * Giriş sırasında oluşan hataları kullanıcıya gösterir.
 * Başarılı girişte kullanıcıyı rolüne göre yönlendirir.
 */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import Header from '../../components/common/Header.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import '../../styles/auth.css';

export default function Login() {

  // Form içerisindeki bilgileri tutuyoruz.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Hata mesajını ve isteğin durumunu tutuyoruz.
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Merkezi oturum yönetiminden login fonksiyonunu alıyoruz.
  const { login } = useAuth();

  // Sayfalar arasında yönlendirme yapmak için kullanıyoruz.
  const navigate = useNavigate();

  // Form gönderildiğinde giriş işlemini gerçekleştiriyoruz.
  async function handleSubmit(e) {

    // Formun sayfayı yenilemesini engelliyoruz.
    e.preventDefault();

    // Önceki hata mesajını temizliyoruz.
    setError('');

    // Giriş işleminin başladığını belirtiyoruz.
    setLoading(true);

    try {

      // Backend üzerinden giriş yapıyoruz.
      const user = await login(email, password);

      // Kullanıcıyı rolüne göre ilgili panele yönlendiriyoruz.
      const dashboards = {
        admin: '/admin',
        doctor: '/doctor',
        pharmacist: '/pharmacist'
      };

      navigate(dashboards[user.role] ?? '/login', {
        replace: true
      });

    } catch (error) {

      // Backend'den gelen hata mesajını gösteriyoruz.
      setError(error.message);

    } finally {

      // İşlem başarılı veya başarısız olsa da yüklemeyi bitiriyoruz.
      setLoading(false);
    }
  }

  return (
    <>
      <Header />

      <main className="auth-page">

        <h1>Login</h1>

        <form className="auth-form" onSubmit={handleSubmit}>

          {/* Giriş sırasında oluşan hatayı gösteriyoruz. */}
          {error && <p className="auth-error" role="alert">{error}</p>}

          <label htmlFor="email">Email</label>

          <input
            id="email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />

          <label htmlFor="password">Password</label>

          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />

          {/* İstek devam ederken tekrar giriş yapılmasını engelliyoruz. */}
          <button type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Login'}
          </button>

        </form>

        <Link to="/register">Go to registration</Link>

      </main>
    </>
  );
}