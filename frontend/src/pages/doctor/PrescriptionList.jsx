import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import {
  ArrowDown,
  ArrowUp,
  ClipboardList,
  ChevronRight,
  Plus,
  Search,
  SearchX,
  User,
} from 'lucide-react';
import PageTitle from '../../components/doctor/PageTitle.jsx';
import StatusBadge from '../../components/doctor/StatusBadge.jsx';
import SuccessMessage from '../../components/doctor/SuccessMessage.jsx';
import TableSkeleton from '../../components/doctor/TableSkeleton.jsx';
import prescriptionService from '../../services/prescriptionService.js';
import { formatDateTime } from '../../utils/formatDate.js';
import { statusLabels } from '../../utils/prescriptionStatus.js';
import '../../styles/doctor.css';

/*
 * Screen 3: "My Prescriptions" list (/doctor/prescriptions).
 * Shows only the prescriptions of the signed-in doctor (the backend filters them).
 */

// Filter chips above the table: "all" + every status
const filterOptions = ['all', 'draft', 'pending', 'approved', 'filled', 'cancelled'];

export default function PrescriptionList() {
  // Message from the previous page (for example after deleting a draft)
  const location = useLocation();
  const [message, setMessage] = useState(location.state?.message ?? '');

  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search box text and the selected filter chip
  // "My Patients" -> "Prescriptions" opens this page already searching for the patient.
  const [search, setSearch] = useState(location.state?.search ?? '');
  // Dashboard boxes open this page with a status already selected.
  const [statusFilter, setStatusFilter] = useState(
    filterOptions.includes(location.state?.status) ? location.state.status : 'all'
  );

  
  // Sort by date: 'desc' = newest first, 'asc' = oldest first
  const [sortOrder, setSortOrder] = useState('desc');

  // Load the list when the page opens.
  useEffect(() => {
    let active = true;

    async function loadPrescriptions() {
      try {
        const data = await prescriptionService.getAll();

        if (!Array.isArray(data)) {
          throw new Error('The server did not return a valid prescription list.');
        }

        if (active) {
          setPrescriptions(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPrescriptions();

    return () => {
      active = false;
    };
  }, []);

  // How many prescriptions each status has (shown on the chips)
  const counts = { all: prescriptions.length };
  for (const prescription of prescriptions) {
    counts[prescription.status] = (counts[prescription.status] ?? 0) + 1;
  }

  // Rows that match the search text and the selected chip
  const term = search.trim().toLowerCase();
  const visiblePrescriptions = prescriptions.filter((prescription) => {
    const matchesStatus = statusFilter === 'all' || prescription.status === statusFilter;
    const matchesSearch =
      term === '' ||
      String(prescription.id).includes(term) ||
      prescription.patient_reference.toLowerCase().includes(term);

    return matchesStatus && matchesSearch;
  });

  // Sort the visible rows by creation date (same date -> by id)
  const sortedPrescriptions = [...visiblePrescriptions].sort((a, b) => {
    const difference = new Date(a.created_at) - new Date(b.created_at) || a.id - b.id;
    return sortOrder === 'asc' ? difference : -difference;
  });

  // Click on the "Date Created" header: switch between newest and oldest first
  function toggleSortOrder() {
    setSortOrder((previous) => (previous === 'desc' ? 'asc' : 'desc'));
  }

  // "Clear filters" button: show all prescriptions again
  function clearFilters() {
    setSearch('');
    setStatusFilter('all');
  }
  return (
    <section className="doctor-page">
      {/* Title and "New prescription" button */}
      <PageTitle
        icon={ClipboardList}
        title="My Prescriptions"
        subtitle="Create, review and manage your patients' prescriptions."
      >
        <Link className="button button-primary" to="/doctor/prescriptions/create">
          <Plus size={18} aria-hidden="true" />
          New prescription
        </Link>
      </PageTitle>

      {message && (
        <SuccessMessage onClose={() => setMessage('')}>{message}</SuccessMessage>
      )}

      {/* Loading: gray placeholder rows */}
      {loading && <TableSkeleton />}

      {!loading && error && <p className="alert" role="alert">{error}</p>}

            {/* The doctor has no prescriptions at all */}
      {!loading && !error && prescriptions.length === 0 && (
        <div className="prescription-table-wrapper">
          <div className="empty-panel">
            <span className="empty-panel-icon">
              <ClipboardList size={32} aria-hidden="true" />
            </span>
            <h2>No prescriptions yet</h2>
            <p>Your prescriptions will appear here after you create them.</p>
            <Link className="button button-primary" to="/doctor/prescriptions/create">
              <Plus size={18} aria-hidden="true" />
              New prescription
            </Link>
          </div>
        </div>
      )}

      {!loading && !error && prescriptions.length > 0 && (
        <>
          {/* Search box and status filter chips */}
          <div className="list-toolbar">
            <div className="search-input">
              <Search size={18} aria-hidden="true" />
              <label htmlFor="prescription-search" className="sr-only">
                Search prescriptions
              </label>
              <input
                id="prescription-search"
                type="search"
                placeholder="Search by prescription ID or patient reference..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="filter-chips" role="group" aria-label="Filter by status">
              {filterOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  className="filter-chip"
                  aria-pressed={statusFilter === option}
                  onClick={() => setStatusFilter(option)}
                >
                  {option === 'all' ? 'All' : statusLabels[option]} ({counts[option] ?? 0})
                </button>
              ))}
            </div>
          </div>

          <div className="prescription-table-wrapper">
            {sortedPrescriptions.length === 0 ? (
              /* Nothing matches the search or the chip */
              <div className="empty-panel">
                <span className="empty-panel-icon">
                  <SearchX size={32} aria-hidden="true" />
                </span>
                <h2>No matching prescriptions</h2>
                <p>Try another search or status filter.</p>
                <button type="button" className="button button-secondary" onClick={clearFilters}>
                  Clear filters
                </button>
              </div>
            ) : (
              /* "responsive-table": on small screens each row becomes a card (see doctor.css) */
              <table className="prescription-table responsive-table">
                <thead>
                  <tr>
                    <th scope="col">Prescription ID</th>
                    <th scope="col">Patient Reference</th>
                    <th
                      scope="col"
                      aria-sort={sortOrder === 'asc' ? 'ascending' : 'descending'}
                    >
                      <button type="button" className="sort-button" onClick={toggleSortOrder}>
                        Date Created
                        {sortOrder === 'asc' ? (
                          <ArrowUp size={16} aria-hidden="true" />
                        ) : (
                          <ArrowDown size={16} aria-hidden="true" />
                        )}
                        <span className="sr-only">
                          {sortOrder === 'asc' ? '(oldest first)' : '(newest first)'}
                        </span>
                      </button>
                    </th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {sortedPrescriptions.map((prescription) => (
                    <tr key={prescription.id}>
                      {/* data-label: column name shown on small screens */}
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
                      <td data-label="Date Created">{formatDateTime(prescription.created_at)}</td>
                      <td data-label="Status">
                        <StatusBadge status={prescription.status} />
                      </td>
                      {/* Opens the detail page (Screen 5) */}
                      <td data-label="Actions">
                        <Link className="table-link row-link" to={`/doctor/prescriptions/${prescription.id}`}>
                          View
                          <ChevronRight size={16} className="row-link-icon" aria-hidden="true" />
                        </Link>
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