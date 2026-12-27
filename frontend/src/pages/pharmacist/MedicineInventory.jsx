import { useContext, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Pill, Plus, Search } from 'lucide-react';
import Alert from '../../components/common/Alert.jsx';
import Button from '../../components/common/Button.jsx';
import Modal from '../../components/common/Modal.jsx';
import PageTitle from '../../components/doctor/PageTitle.jsx';
import SuccessMessage from '../../components/doctor/SuccessMessage.jsx';
import TableSkeleton from '../../components/doctor/TableSkeleton.jsx';
import StockBadge from '../../components/pharmacist/StockBadge.jsx';
import { AuthContext } from '../../context/AuthContext.jsx';
import useMedicines from '../../hooks/useMedicines.js';
import medicineService from '../../services/medicineService.js';
import useStockSettings from '../../hooks/useStockSettings.js';
import '../../styles/doctor.css';

// Screen 8: medicine and stock list (/pharmacist/inventory).
export default function MedicineInventory() {
  const { user } = useContext(AuthContext) ?? {};
  const isAdmin = user?.role === 'admin';

  const location = useLocation();
  const [message, setMessage] = useState(location.state?.message ?? '');

  const [search, setSearch] = useState('');
  // The pharmacist dashboard can open this page with "only low stock" turned on.
  const [onlyLow, setOnlyLow] = useState(location.state?.onlyLow ?? false);
  const stock = useMedicines(search);

  // Admin tarafından belirlenen düşük stok eşiğini getirir.
  const settings = useStockSettings();
  const { medicines, setMedicines } = stock;
  const loading = stock.loading || settings.loading;
  const error = stock.error || settings.error;
  const threshold = settings.threshold;

  const [toDelete, setToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const visibleMedicines = onlyLow
    ? medicines.filter((medicine) => medicine.stock_quantity <= threshold)
    : medicines;

  async function handleDelete() {
    setDeleteError('');

    try {
      await medicineService.remove(toDelete.id);
      setMedicines((previous) => previous.filter((medicine) => medicine.id !== toDelete.id));
      setMessage(`${toDelete.name} deleted.`);
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setToDelete(null);
    }
  }

  return (
    <section className="doctor-page">
      <PageTitle icon={Pill} title="Medicine Inventory" subtitle="Search medicines and follow the stock.">
        <Link className="button button-primary" to="/pharmacist/inventory/new">
          <Plus size={18} aria-hidden="true" />
          New medicine
        </Link>
      </PageTitle>

      {message && <SuccessMessage onClose={() => setMessage('')}>{message}</SuccessMessage>}
      {deleteError && <Alert>{deleteError}</Alert>}
      {error && <Alert>{error}</Alert>}

      <div className="list-toolbar">
        <div className="search-input">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search by medicine name..."
            aria-label="Search medicines"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <button
          type="button"
          className="filter-chip"
          aria-pressed={onlyLow}
          onClick={() => setOnlyLow((previous) => !previous)}
        >
          Low stock only
        </button>
      </div>

      {loading && <TableSkeleton />}

      {!loading && !error && visibleMedicines.length === 0 && (
        <p className="empty-state">No medicines found.</p>
      )}

      {!loading && !error && visibleMedicines.length > 0 && (
        <div className="prescription-table-wrapper">
          <table className="prescription-table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Stock</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleMedicines.map((medicine) => (
                <tr key={medicine.id}>
                  <td>{medicine.name}</td>
                  <td>{medicine.stock_quantity} {medicine.unit}</td>
                  <td>
                    <StockBadge quantity={medicine.stock_quantity} threshold={threshold} />
                  </td>
                  <td>
                    <span className="cell-with-icon">
                      <Link className="table-link" to={`/pharmacist/inventory/${medicine.id}/edit`}>
                        Edit
                      </Link>
                      {isAdmin && (
                        <Button
                          className="button-danger-outline button-small"
                          onClick={() => setToDelete(medicine)}
                        >
                          Delete
                        </Button>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={toDelete !== null} title="Delete medicine" onClose={() => setToDelete(null)}>
        <p>Are you sure you want to delete {toDelete?.name}?</p>
        <div className="modal-actions">
          <Button className="button-secondary" onClick={() => setToDelete(null)}>Cancel</Button>
          <Button className="button-danger" onClick={handleDelete}>Yes, delete</Button>
        </div>
      </Modal>
    </section>
  );
}