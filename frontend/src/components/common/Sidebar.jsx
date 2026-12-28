import { NavLink } from 'react-router';

export default function Sidebar({ items = [] }) {
  return (
    <aside className="sidebar">
      <nav aria-label="Dashboard navigation">
        <ul>
          {items.map(({ path, label, icon: Icon }) => (
            <li key={path}>
              <NavLink className="sidebar-link" to={path} end>
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
