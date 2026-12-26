// Page heading: an icon, a title, an optional subtitle,
// and optional buttons on the right (passed as children).
export default function PageTitle({ icon: Icon, title, subtitle, children }) {
  return (
    <div className="page-header">
      <div className="page-title">
        {Icon && (
          <span className="page-title-icon">
            <Icon size={28} aria-hidden="true" />
          </span>
        )}
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}