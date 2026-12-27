// Tablo yüklenirken gösterilen gri "yer tutucu satırlar".
// rows: kaç tane yer tutucu satır gösterileceği
export default function TableSkeleton({ rows = 4 }) {
  return (
    <div className="prescription-table-wrapper" aria-busy="true">
      <span className="sr-only">Loading...</span>
      {Array.from({ length: rows }, (_, index) => (
        <div className="skeleton-row" key={index} aria-hidden="true">
          <span className="skeleton skeleton-short" />
          <span className="skeleton" />
          <span className="skeleton" />
          <span className="skeleton skeleton-pill" />
          <span className="skeleton skeleton-short" />
        </div>
      ))}
    </div>
  );
}