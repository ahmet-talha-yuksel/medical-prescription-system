/*
 * Register.jsx
 *
 * Yeni kullanıcıların sisteme kayıt olmasını sağlar.
 * Kullanıcı bilgilerini AuthContext üzerinden backend'e iletir.
 * Doktor ve eczacı rollerinde kayıt yapılmasına izin verir.
 * Kayıt sırasında oluşan hataları kullanıcıya gösterir.
 * Başarılı kayıt sonrasında giriş sayfasına yönlendirir.
 */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import Header from '../../components/common/Header.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import '../../styles/auth.css';

export default function Register() {

  // Kullanıcının kayıt bilgilerini tutuyoruz.
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('doctor');

  // Hata mesajını ve isteğin durumunu tutuyoruz.
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Merkezi oturum yönetiminden register fonksiyonunu alıyoruz.
  const { register } = useAuth();

  // Sayfalar arasında yönlendirme yapmak için kullanıyoruz.
  const navigate = useNavigate();

  // Form gönderildiğinde kayıt işlemini gerçekleştiriyoruz.
  async function handleSubmit(e) {

    // Formun sayfayı yenilemesini engelliyoruz.
    e.preventDefault();

    // Önceki hata mesajını temizliyoruz.
    setError('');

    // Kayıt işleminin başladığını belirtiyoruz.
    setLoading(true);

    try {

      // Kullanıcı bilgilerini backend'e gönderiyoruz.
      await register(name, email, password, role);

      // Başarılı kayıt sonrasında giriş sayfasına yönlendiriyoruz.
      navigate('/login', { replace: true });

    } catch (error) {

      // Backend'den gelen hata mesajını gösteriyoruz.
      setError(error.message);

    } finally {

      // Kayıt işleminin tamamlandığını belirtiyoruz.
      setLoading(false);
    }
  }

  return (
    <>
      <Header />

      <main className="auth-page">

        <h1>Register</h1>

        <form className="auth-form" onSubmit={handleSubmit}>

          {/* Kayıt sırasında oluşan hatayı gösteriyoruz. */}
          {error && <p className="auth-error" role="alert">{error}</p>}

          <label htmlFor="name">Full Name</label>

          <input
            id="name"
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            maxLength={100}
            required
          />

          <label htmlFor="email">Email</label>

          <input
            id="email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            maxLength={150}
            required
          />

          <label htmlFor="password">Password</label>

          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
          />

          {/* Kullanıcının kayıt olmak istediği rolü seçmesini sağlıyoruz. */}
          <label htmlFor="role">Role</label>

          <select
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            required
          >
            <option value="doctor">Doctor</option>
            <option value="pharmacist">Pharmacist</option>
          </select>

          {/* İstek devam ederken tekrar kayıt yapılmasını engelliyoruz. */}
          <button type="submit" disabled={loading}>
            {loading ? 'Registering...' : 'Register'}
          </button>

        </form>

        <Link to="/login">Go to login</Link>

      </main>
    </>
  );
}