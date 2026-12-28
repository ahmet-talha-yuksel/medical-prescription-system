import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  ClipboardList,
  Clock,
  ChevronRight,
  FileText,
  LayoutDashboard,
  PackageCheck,
  Pill,
  Plus,
  User,
  Users,
  Workflow,
} from 'lucide-react';
import PageTitle from '../../components/doctor/PageTitle.jsx';
import PrescriptionFlow from '../../components/doctor/PrescriptionFlow.jsx';
import StatCard from '../../components/doctor/StatCard.jsx';
import StatusBadge from '../../components/doctor/StatusBadge.jsx';
import TableSkeleton from '../../components/doctor/TableSkeleton.jsx';
import LowStockList from '../../components/pharmacist/LowStockList.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import useMedicines from '../../hooks/useMedicines.js';
import prescriptionService from '../../services/prescriptionService.js';
import { formatDateTime } from '../../utils/formatDate.js';
import '../../styles/doctor.css';

/*
 * Screen 1: Doctor dashboard (/doctor).
 * Summary of the signed-in doctor's prescriptions:
 * numbers per status, the latest prescriptions, drafts not sent yet,
 * where the prescriptions are in the flow, and medicines that are running low.
 * Data: GET /api/prescriptions (same list as "My Prescriptions") and GET /api/medicines.
 */

// How many rows the "Recent prescriptions" table shows
const RECENT_COUNT = 5;

export default function DoctorDashboard() {
  const { user } = useAuth();

  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // All medicines, for the "Running low" box (it has its own loading / error)
  const stock = useMedicines('');

  // Load the doctor's prescriptions when the page opens.
  useEffect(() => {
    let active = true;

    async function loadPrescriptions() {
      try {
        const data = await prescriptionService.getAll();

        if (!Array.isArray(data)) {
          throw new Error('The server did not return a valid prescription list.');
        }

        if (active) setPrescriptions(data);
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
  }, []);

  // Numbers for the stat cards
  const countByStatus = {};
  for (const prescription of prescriptions) {
    countByStatus[prescription.status] = (countByStatus[prescription.status] ?? 0) + 1;
  }
  const atPharmacy = (countByStatus.pending ?? 0) + (countByStatus.approved ?? 0);
  const patientCount = new Set(prescriptions.map((p) => p.patient_reference)).size;

  // Newest first (same date -> higher id first)
  const sorted = [...prescriptions].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at) || b.id - a.id
  );
  const recent = sorted.slice(0, RECENT_COUNT);
  const drafts = sorted.filter((p) => p.status === 'draft');

  return (
    <section className="doctor-page role-dashboard">
      <PageTitle
        icon={LayoutDashboard}
        title={user?.name ? `Welcome, ${user.name}` : 'Doctor Dashboard'}
        subtitle="An overview of your prescriptions and patients."
      >
        <Link className="button button-primary" to="/doctor/prescriptions/create">
          <Plus size={18} aria-hidden="true" />
          New prescription
        </Link>
      </PageTitle>

      {loading && <TableSkeleton rows={3} />}

      {!loading && error && <p className="alert" role="alert">{error}</p>}

      {!loading && !error && (
        <>
          {/* Numbers per status */}
          <div className="stat-grid">
            <StatCard
              icon={ClipboardList}
              label="Total prescriptions"
              value={prescriptions.length}
              tone="primary"
              to="/doctor/prescriptions"
            />
            <StatCard
              icon={FileText}
              label="Drafts"
              value={countByStatus.draft ?? 0}
              hint="Not sent to the pharmacy yet"
              tone="draft"
              to="/doctor/prescriptions"
              state={{ status: 'draft' }}
            />
            <StatCard
              icon={Clock}
              label="At the pharmacy"
              value={atPharmacy}
              hint="Pending or approved"
              tone="pending"
              to="/doctor/prescriptions"
              state={{ status: 'pending' }}
            />
            <StatCard
              icon={PackageCheck}
              label="Filled"
              value={countByStatus.filled ?? 0}
              tone="filled"
              to="/doctor/prescriptions"
              state={{ status: 'filled' }}
            />
            <StatCard
              icon={Users}
              label="Patients"
              value={patientCount}
              tone="patients"
              to="/doctor/patients"
            />
          </div>

          {prescriptions.length === 0 ? (
            /* New doctor: nothing to summarize yet */
            <div className="prescription-table-wrapper">
              <div className="empty-panel">
                <span className="empty-panel-icon">
                  <ClipboardList size={32} aria-hidden="true" />
                </span>
                <h2>No prescriptions yet</h2>
                <p>Create your first prescription to see a summary here.</p>
                <Link className="button button-primary" to="/doctor/prescriptions/create">
                  <Plus size={18} aria-hidden="true" />
                  New prescription
                </Link>
              </div>
            </div>
          ) : (
            <div className="dashboard-grid">
              {/* Latest prescriptions */}
              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">
                    <ClipboardList size={22} aria-hidden="true" />
                    Recent prescriptions
                  </h2>
                  <Link className="table-link" to="/doctor/prescriptions">
                    View all
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>

                <div className="prescription-table-wrapper">
                  <table className="prescription-table responsive-table">
                    <thead>
                      <tr>
                        <th scope="col">Prescription ID</th>
                        <th scope="col">Patient Reference</th>
                        <th scope="col">Date Created</th>
                        <th scope="col">Status</th>
                        <th scope="col">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recent.map((prescription) => (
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
                          <td data-label="Date Created">
                            {formatDateTime(prescription.created_at)}
                          </td>
                          <td data-label="Status">
                            <StatusBadge status={prescription.status} />
                          </td>
                          <td data-label="Actions">
                            <Link
                              className="table-link row-link"
                              to={`/doctor/prescriptions/${prescription.id}`}
                            >
                              View
                              <ChevronRight size={16} className="row-link-icon" aria-hidden="true" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Drafts the doctor still has to send */}
              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">
                    <FileText size={22} aria-hidden="true" />
                    Drafts to send
                  </h2>
                </div>

                {drafts.length === 0 ? (
                  <p className="empty-state">
                    All your prescriptions have been sent to the pharmacy.
                  </p>
                ) : (
                  <ul className="draft-list">
                    {drafts.map((draft) => (
                      <li key={draft.id}>
                        <Link to={`/doctor/prescriptions/${draft.id}`}>
                          <span className="rx-icon" aria-hidden="true">Rx</span>
                          <span className="draft-list-text">
                            <strong>#{draft.id} · {draft.patient_reference}</strong>
                            <small>{formatDateTime(draft.created_at)}</small>
                          </span>
                          <ArrowRight size={16} className="muted-icon" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Where the prescriptions are: draft -> pending -> approved -> filled */}
              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">
                    <Workflow size={22} aria-hidden="true" />
                    Prescription flow
                  </h2>
                </div>
                <PrescriptionFlow counts={countByStatus} total={prescriptions.length} />
              </div>

              {/* Medicines that are out of stock or almost out */}
              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">
                    <Pill size={22} aria-hidden="true" />
                    Running low
                  </h2>
                </div>
                <p className="card-subtitle">Check before you prescribe these medicines.</p>
                <LowStockList
                  medicines={stock.medicines}
                  loading={stock.loading}
                  error={stock.error}
                />
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
