import { Link } from 'react-router';

/**
 * One number box on a dashboard.
 * Props:
 *  - icon: lucide icon component
 *  - label, value, hint: texts (hint is optional)
 *  - tone: color of the icon (primary, draft, pending, approved, filled, patients, danger)
 *  - to / state: optional link; the whole box becomes clickable
 */
export default function StatCard({ icon: Icon, label, value, hint, tone = 'primary', to, state }) {
  const content = (
    <>
      <span className="stat-icon">
        <Icon size={22} aria-hidden="true" />
      </span>
      <div>
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
        {hint && <p className="stat-hint">{hint}</p>}
      </div>
    </>
  );

  if (to) {
    return (
      <Link className={`stat-card stat-${tone} stat-card-link`} to={to} state={state}>
        {content}
      </Link>
    );
  }

  return <div className={`stat-card stat-${tone}`}>{content}</div>;
}
