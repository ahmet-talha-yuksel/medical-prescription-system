import { Link } from 'react-router';
import { CircleCheck, Pill } from 'lucide-react';
import StockBadge from './StockBadge.jsx';
import { LOW_STOCK_THRESHOLD } from '../../utils/stock.js';

/**
 * Medicines that are out of stock or running low, lowest stock first.
 * Props:
 *  - medicines: list from GET /api/medicines
 *  - loading, error: state of that request
 *  - limit: how many rows to show (default 6)
 *  - editable: true -> each row links to the medicine's edit page (pharmacist / admin)
 */
export default function LowStockList({ medicines, loading, error, limit = 6, editable = false }) {
  if (loading) {
    return <p className="empty-state">Loading stock...</p>;
  }

  if (error) {
    return <p className="alert" role="alert">{error}</p>;
  }

  const low = medicines
    .filter((medicine) => medicine.stock_quantity <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.stock_quantity - b.stock_quantity || a.name.localeCompare(b.name));

  if (low.length === 0) {
    return (
      <p className="empty-state stock-all-good">
        <CircleCheck size={20} aria-hidden="true" />
        Every medicine has more than {LOW_STOCK_THRESHOLD} units in stock.
      </p>
    );
  }

  return (
    <>
      <ul className="stock-list">
        {low.slice(0, limit).map((medicine) => {
          const row = (
            <>
              <Pill size={18} className="muted-icon" aria-hidden="true" />
              <span className="stock-list-text">
                <strong>{medicine.name}</strong>
                <small>
                  {medicine.stock_quantity} {medicine.unit} left
                </small>
              </span>
              <StockBadge quantity={medicine.stock_quantity} threshold={LOW_STOCK_THRESHOLD} />
            </>
          );

          return (
            <li key={medicine.id}>
              {editable ? (
                <Link to={`/pharmacist/inventory/${medicine.id}/edit`} aria-label={`Update stock of ${medicine.name}`}>
                  {row}
                </Link>
              ) : (
                <div>{row}</div>
              )}
            </li>
          );
        })}
      </ul>

      {low.length > limit && (
        <p className="stock-list-more">+ {low.length - limit} more medicines with low stock</p>
      )}
    </>
  );
}
