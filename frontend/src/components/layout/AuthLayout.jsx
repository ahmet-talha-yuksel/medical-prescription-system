/*
 * AuthLayout.jsx
 *
 * Giriş ve kayıt sayfalarının ortak düzeni.
 * Sol tarafta fotoğraf ve kısa tanıtım, sağ tarafta form kartı bulunur.
 * Küçük ekranlarda fotoğraf gizlenir, form tek başına kalır.
 *
 * Props:
 *  - title: kartın başlığı
 *  - subtitle: başlığın altındaki açıklama
 *  - children: form
 *  - footer: kartın altındaki bağlantı (ör. "Hesabın yok mu?")
 */
import ThemeToggle from '../common/ThemeToggle.jsx';
import BrandLogo from '../common/BrandLogo.jsx';
import { ClipboardList, PackageCheck, ShieldCheck } from 'lucide-react';
import authPhoto from '../../assets/images/auth-doctor.webp';
import '../../styles/auth.css';

const highlights = [
  { icon: ClipboardList, text: 'Doctors write and send prescriptions' },
  { icon: PackageCheck, text: 'Pharmacists approve and fill them from stock' },
  { icon: ShieldCheck, text: 'Every role sees only its own tools' },
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth-shell">
      {/* Fotoğraf yalnızca süsleme amaçlı, ekran okuyucular atlar. */}
      <aside
        className="auth-visual"
        style={{ backgroundImage: `url(${authPhoto})` }}
      >
        <div className="auth-visual-text">
          <h2>Prescriptions, from the doctor's desk to the pharmacy shelf.</h2>
          <ul>
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text}>
                <Icon size={20} aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>

        <small className="auth-credit">Photo: Unsplash</small>
      </aside>

      <main className="auth-main">
        <div className="auth-theme"><ThemeToggle /></div>
        <div className="auth-card">
          <div className="auth-brand"><BrandLogo /></div>

          <h1>{title}</h1>
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}

          {children}

          {footer && <p className="auth-footer">{footer}</p>}
        </div>
      </main>
    </div>
  );
}
