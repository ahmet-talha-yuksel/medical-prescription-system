// Colored pill for the stock level (colors come from doctor.css).
export default function StockBadge({ quantity, threshold }) {
  if (quantity === 0) {
    return <span className="status-badge status-cancelled">Out of stock</span>;
  }

  return quantity <= threshold ? (
    <span className="status-badge status-pending">Low stock</span>
  ) : (
    <span className="status-badge status-approved">In stock</span>
  );
}
