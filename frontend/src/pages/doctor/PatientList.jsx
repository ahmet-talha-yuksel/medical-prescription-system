import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ClipboardList, Plus, Search, SearchX, User, Users } from 'lucide-react';
import PageTitle from '../../components/doctor/PageTitle.jsx';
import StatusBadge from '../../components/doctor/StatusBadge.jsx';
import TableSkeleton from '../../components/doctor/TableSkeleton.jsx';
import prescriptionService from '../../services/prescriptionService.js';
import { formatDateTime } from '../../utils/formatDate.js';
import '../../styles/doctor.css';

/*
 * Screen 2: Patient list (/doctor/patients).
 * There is no separate patients table: a patient is the "patient reference"
 * written on a prescription. This page groups the signed-in doctor's
 * prescriptions by patient reference (GET /api/prescriptions).
 */

// Statuses that are still "open" (not filled or cancelled)
const OPEN_STATUSES = ['draft', 'pending', 'approved'];

// Turns the prescription list into one row per patient.
function groupByPatient(prescriptions) {
  const patients = new Map();

  for (const prescription of prescriptions) {
    const reference = prescription.patient_reference;
    let patient = patients.get(reference);

    if (!patient) {
      patient = { reference, total: 0, open: 0, latest: prescription };
      patients.set(reference, patient);
    }

    patient.total += 1;
    if (OPEN_STATUSES.includes(prescription.status)) patient.open += 1;

    const isNewer =
      new Date(prescription.created_at) - new Date(patient.latest.created_at) ||
      prescription.id - patient.latest.id;
    if (isNewer > 0) patient.latest = prescription;
  }

  // Patient with the most recent prescription first
  return [...patients.values()].sort(
    (a, b) =>
      new Date(b.latest.created_at) - new Date(a.latest.created_at) ||
      b.latest.id - a.latest.id
  );
}

export default function PatientList() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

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

  const patients = groupByPatient(prescriptions);

  const term = search.trim().toLowerCase();
  const visiblePatients = patients.filter(
    (patient) => term === '' || patient.reference.toLowerCase().includes(term)
  );

  return (
    <section className="doctor-page">
      <PageTitle
        icon={Users}
        title="My Patients"
        subtitle="Patients you have written prescriptions for."
      >
        <Link className="button button-primary" to="/doctor/prescriptions/create">
          <Plus size={18} aria-hidden="true" />
          New prescription
        </Link>
      </PageTitle>

      {loading && <TableSkeleton />}

      {!loading && error && <p className="alert" role="alert">{error}</p>}

      {/* No prescriptions -> no patients */}
      {!loading && !error && patients.length === 0 && (
        <div className="prescription-table-wrapper">
          <div className="empty-panel">
            <span className="empty-panel-icon">
              <Users size={32} aria-hidden="true" />
            </span>
            <h2>No patients yet</h2>
            <p>A patient appears here after you write a prescription for them.</p>
            <Link className="button button-primary" to="/doctor/prescriptions/create">
              <Plus size={18} aria-hidden="true" />
              New prescription
            </Link>
          </div>
        </div>
      )}

      {!loading && !error && patients.length > 0 && (
        <>
          <div className="list-toolbar">
            <div className="search-input">
              <Search size={18} aria-hidden="true" />
              <label htmlFor="patient-search" className="sr-only">
                Search patients
              </label>
              <input
                id="patient-search"
                type="search"
                placeholder="Search by patient reference..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <p className="list-count">
              {visiblePatients.length} of {patients.length} patients
            </p>
          </div>

          <div className="prescription-table-wrapper">
            {visiblePatients.length === 0 ? (
              <div className="empty-panel">
                <span className="empty-panel-icon">
                  <SearchX size={32} aria-hidden="true" />
                </span>
                <h2>No matching patients</h2>
                <p>Try another patient reference.</p>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setSearch('')}
                >
                  Clear search
                </button>
              </div>
            ) : (
              <table className="prescription-table responsive-table">
                <thead>
                  <tr>
                    <th scope="col">Patient Reference</th>
                    <th scope="col">Prescriptions</th>
                    <th scope="col">Open</th>
                    <th scope="col">Last Prescription</th>
                    <th scope="col">Last Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visiblePatients.map((patient) => (
                    <tr key={patient.reference}>
                      <td data-label="Patient">
                        <span className="cell-with-icon">
                          <User size={18} className="muted-icon" aria-hidden="true" />
                          <strong>{patient.reference}</strong>
                        </span>
                      </td>
                      <td data-label="Prescriptions">{patient.total}</td>
                      <td data-label="Open">{patient.open}</td>
                      <td data-label="Last Prescription">
                        {formatDateTime(patient.latest.created_at)}
                      </td>
                      <td data-label="Last Status">
                        <StatusBadge status={patient.latest.status} />
                      </td>
                      <td data-label="Actions">
                        <span className="row-actions">
                          {/* My Prescriptions, filtered to this patient */}
                          <Link
                            className="table-link"
                            to="/doctor/prescriptions"
                            state={{ search: patient.reference }}
                          >
                            <ClipboardList size={16} aria-hidden="true" />
                            Prescriptions
                          </Link>
                          {/* New prescription with the patient reference filled in */}
                          <Link
                            className="table-link"
                            to="/doctor/prescriptions/create"
                            state={{ patientReference: patient.reference }}
                          >
                            <Plus size={16} aria-hidden="true" />
                            New
                          </Link>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </section>
  );
}
