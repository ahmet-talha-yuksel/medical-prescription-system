import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ChevronRight, ClipboardList, Search } from 'lucide-react';
import Alert from '../../components/common/Alert.jsx';
import PageTitle from '../../components/doctor/PageTitle.jsx';
import StatusBadge from '../../components/doctor/StatusBadge.jsx';
import TableSkeleton from '../../components/doctor/TableSkeleton.jsx';
import pharmacistService from '../../services/pharmacistService.js';
import { formatDateTime } from '../../utils/formatDate.js';
import '../../styles/doctor.css';

// Screen 6: submitted and approved prescriptions (/pharmacist/fulfillment).
export default function PendingPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadPrescriptions() {
      try {
        const data = await pharmacistService.getWaiting(search);
        if (active) {
          setPrescriptions(data);
          setError('');
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPrescriptions();

    return () => {
      active = false;
    };
  }, [search]);

  return (
    <section className="doctor-page">
      <PageTitle
        icon={ClipboardList}
        title="Waiting Prescriptions"
        subtitle="Approve and fill the prescriptions sent by doctors."
      />

      {error && <Alert>{error}</Alert>}

      <div className="list-toolbar">
        <div className="search-input">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search by patient reference..."
            aria-label="Search prescriptions"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      {loading && <TableSkeleton />}

      {!loading && !error && prescriptions.length === 0 && (
        <p className="empty-state">No waiting prescriptions.</p>
      )}

      {!loading && !error && prescriptions.length > 0 && (
        <div className="prescription-table-wrapper">
          <table className="prescription-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Patient</th>
                <th scope="col">Date</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {prescriptions.map((prescription) => (
                <tr key={prescription.id}>
                  <td>#{prescription.id}</td>
                  <td>{prescription.patient_reference}</td>
                  <td>{formatDateTime(prescription.created_at)}</td>
                  <td><StatusBadge status={prescription.status} /></td>
                  <td>
                    <Link className="table-link row-link" to={`/pharmacist/fulfillment/${prescription.id}`}>
                      Open
                      <ChevronRight size={16} className="row-link-icon" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
