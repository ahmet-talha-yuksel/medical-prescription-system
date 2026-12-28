import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  CircleCheck,
  ClipboardList,
  Clock,
  ChevronRight,
  LayoutDashboard,
  PackageX,
  Pill,
  Plus,
  TriangleAlert,
  User,
  Zap,
} from 'lucide-react';
import PageTitle from '../../components/doctor/PageTitle.jsx';
import StatCard from '../../components/doctor/StatCard.jsx';
import StatusBadge from '../../components/doctor/StatusBadge.jsx';
import TableSkeleton from '../../components/doctor/TableSkeleton.jsx';
import LowStockList from '../../components/pharmacist/LowStockList.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import useMedicines from '../../hooks/useMedicines.js';
import pharmacistService from '../../services/pharmacistService.js';
import { formatDateTime } from '../../utils/formatDate.js';
import { stockLevel } from '../../utils/stock.js';
import useStockSettings from '../../hooks/useStockSettings.js';
import '../../styles/doctor.css';

/*
 * Pharmacist dashboard (/pharmacist).
 * The work queue (prescriptions waiting for approval or filling, oldest first)
 * and the state of the stock.
 * Data: GET /api/pharmacists/prescriptions and GET /api/medicines.
 * Stock settings: GET /api/medicines/settings.
 */

// How many prescriptions the "Next in queue" table shows
const QUEUE_COUNT = 6;

export default function PharmacistDashboard() {
  const { user } = useAuth();

  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // All medicines (has its own loading / error)
  const stock = useMedicines('');

  // Admin tarafından belirlenen düşük stok eşiğini getirir.
  const settings = useStockSettings();
  const threshold = settings.threshold;

  // Stok ve sistem ayarlarının yükleme durumlarını birleştirir.
  const stockLoading = stock.loading || settings.loading;
  const stockError = stock.error || settings.error;

  // Load the waiting prescriptions when the page opens.
  useEffect(() => {
    let active = true;

    async function loadQueue() {
      try {
        const data = await pharmacistService.getWaiting('');

        if (!Array.isArray(data)) {
          throw new Error('The server did not return a valid prescription list.');
        }

        if (active) setQueue(data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadQueue();

    return () => {
      active = false;
    };
  }, []);

  // Oldest first: the prescription that has waited longest is next.
  const sortedQueue = [...queue].sort(
    (a, b) => new Date(a.created_at) - new Date(b.created_at) || a.id - b.id
  );
  const pendingCount = queue.filter((p) => p.status === 'pending').length;
  const approvedCount = queue.filter((p) => p.status === 'approved').length;

  // Stock numbers
  const levels = { ok: 0, low: 0, out: 0 };
  for (const medicine of stock.medicines) {
    levels[stockLevel(medicine.stock_quantity, threshold)] += 1;
  }
  const medicineCount = stock.medicines.length;
  const stockValue = (value) => (stockLoading || stockError ? '–' : value);

  return (
    <section className="doctor-page role-dashboard">
      <PageTitle
        icon={LayoutDashboard}
        title={user?.name ? `Welcome, ${user.name}` : 'Pharmacist Dashboard'}
        subtitle="Prescriptions waiting for you and the state of the stock."
      >
        <Link className="button button-primary" to="/pharmacist/fulfillment">
          <ClipboardList size={18} aria-hidden="true" />
          Waiting prescriptions
        </Link>
      </PageTitle>

      {/* Numbers */}
      <div className="stat-grid">
        <StatCard
          icon={Clock}
          label="Waiting for approval"
          value={loading || error ? '–' : pendingCount}
          hint="Sent by doctors"
          tone="pending"
          to="/pharmacist/fulfillment"
        />
        <StatCard
          icon={CircleCheck}
          label="Ready to fill"
          value={loading || error ? '–' : approvedCount}
          hint="Approved, not filled yet"
          tone="approved"
          to="/pharmacist/fulfillment"
        />
        <StatCard
          icon={Pill}
          label="Medicines"
          value={stockValue(medicineCount)}
          hint="In the inventory"
          tone="primary"
          to="/pharmacist/inventory"
        />
        <StatCard
          icon={TriangleAlert}
          label="Low stock"
          value={stockValue(levels.low)}
          hint={threshold === null ? 'Threshold unavailable' : `${threshold} units or fewer`}
          tone="pending"
          to="/pharmacist/inventory"
          state={{ onlyLow: true }}
        />
        <StatCard
          icon={PackageX}
          label="Out of stock"
          value={stockValue(levels.out)}
          hint="Cannot be filled"
          tone="danger"
          to="/pharmacist/inventory"
          state={{ onlyLow: true }}
        />
      </div>

      <div className="dashboard-grid">
        {/* Work queue */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <ClipboardList size={22} aria-hidden="true" />
              Next in queue
            </h2>
            <Link className="table-link" to="/pharmacist/fulfillment">
              View all
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {loading && <TableSkeleton rows={3} />}

          {!loading && error && <p className="alert" role="alert">{error}</p>}

          {!loading && !error && sortedQueue.length === 0 && (
            <p className="empty-state stock-all-good">
              <CircleCheck size={20} aria-hidden="true" />
              No prescriptions are waiting. You are all caught up.
            </p>
          )}

          {!loading && !error && sortedQueue.length > 0 && (
            <div className="prescription-table-wrapper">
              <table className="prescription-table responsive-table">
                <thead>
                  <tr>
                    <th scope="col">Prescription ID</th>
                    <th scope="col">Patient Reference</th>
                    <th scope="col">Sent</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedQueue.slice(0, QUEUE_COUNT).map((prescription) => (
                    <tr key={prescription.id}>
                      <td data-label="Prescription ID">
                        <span className="cell-with-icon">
                          <span className="rx-icon" aria-hidden="true">Rx</span>
                          <strong>#{prescription.id}</strong>
                        </span>
                      </td>
                      <td data-label="Patient">
                        <span className="cell-with-icon">
                          <User size={18} className="muted-icon" aria-hidden="true" />
                          {prescription.patient_reference}
                        </span>
                      </td>
                      <td data-label="Sent">{formatDateTime(prescription.created_at)}</td>
                      <td data-label="Status">
                        <StatusBadge status={prescription.status} />
                      </td>
                      <td data-label="Actions">
                        <Link
                          className="table-link row-link"
                          to={`/pharmacist/fulfillment/${prescription.id}`}
                        >
                          {prescription.status === 'pending' ? 'Review' : 'Fill'}
                          <ChevronRight size={16} className="row-link-icon" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !error && sortedQueue.length > QUEUE_COUNT && (
            <p className="stock-list-more">
              + {sortedQueue.length - QUEUE_COUNT} more waiting prescriptions
            </p>
          )}
        </div>

        {/* Stock alerts */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <TriangleAlert size={22} aria-hidden="true" />
              Stock alerts
            </h2>
            <Link className="table-link" to="/pharmacist/inventory" state={{ onlyLow: true }}>
              Inventory
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <p className="card-subtitle">Click a medicine to update its stock.</p>
          <LowStockList
            medicines={stock.medicines}
            loading={stockLoading}
            error={stockError}
            threshold={threshold}
            editable
          />
        </div>

        {/* Stock health: one bar split into in stock / low / out */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Pill size={22} aria-hidden="true" />
              Stock overview
            </h2>
          </div>

          {stockLoading && <p className="empty-state">Loading stock...</p>}

          {!stockLoading && stockError && (
            <p className="alert" role="alert">{stockError}</p>
          )}

          {!stockLoading && !stockError && medicineCount === 0 && (
            <p className="empty-state">No medicines in the inventory yet.</p>
          )}

          {!stockLoading && !stockError && medicineCount > 0 && (
            <>
              <div
                className="stock-bar"
                role="img"
                aria-label={`${levels.ok} in stock, ${levels.low} low, ${levels.out} out of stock`}
              >
                {['ok', 'low', 'out'].map(
                  (level) =>
                    levels[level] > 0 && (
                      <span
                        key={level}
                        className={`stock-bar-${level}`}
                        style={{ flexGrow: levels[level] }}
                      />
                    )
                )}
              </div>

              <ul className="stock-legend">
                <li>
                  <span className="legend-dot stock-bar-ok" aria-hidden="true" />
                  In stock <strong>{levels.ok}</strong>
                </li>
                <li>
                  <span className="legend-dot stock-bar-low" aria-hidden="true" />
                  Low stock <strong>{levels.low}</strong>
                </li>
                <li>
                  <span className="legend-dot stock-bar-out" aria-hidden="true" />
                  Out of stock <strong>{levels.out}</strong>
                </li>
              </ul>
            </>
          )}
        </div>

        {/* Shortcuts */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Zap size={22} aria-hidden="true" />
              Quick actions
            </h2>
          </div>
          <div className="quick-actions">
            <Link className="quick-action" to="/pharmacist/fulfillment">
              <ClipboardList size={20} aria-hidden="true" />
              <span>
                <strong>Waiting prescriptions</strong>
                <small>Approve and fill</small>
              </span>
            </Link>
            <Link className="quick-action" to="/pharmacist/inventory">
              <Pill size={20} aria-hidden="true" />
              <span>
                <strong>Medicine inventory</strong>
                <small>Search and update stock</small>
              </span>
            </Link>
            <Link className="quick-action" to="/pharmacist/inventory/new">
              <Plus size={20} aria-hidden="true" />
              <span>
                <strong>New medicine</strong>
                <small>Add to the inventory</small>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}