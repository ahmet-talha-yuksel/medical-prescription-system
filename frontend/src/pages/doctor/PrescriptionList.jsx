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
 * Ekran 3: "Reçetelerim" listesi (/doctor/prescriptions).
 * Sadece giriş yapan doktorun reçetelerini gösterir (filtreyi backend yapar).
 */

// Tablonun üstündeki filtre butonları: "all" + her durum
const filterOptions = ['all', 'draft', 'pending', 'approved', 'filled', 'cancelled'];

export default function PrescriptionList() {
  // Önceki sayfadan gelen mesaj (örneğin bir taslak silindikten sonra)
  const location = useLocation();
  const [message, setMessage] = useState(location.state?.message ?? '');

  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Arama kutusundaki yazı ve seçili filtre
  // "My Patients" -> "Prescriptions" bu sayfayı o hasta aranmış şekilde açar.
  const [search, setSearch] = useState(location.state?.search ?? '');
  // Dashboard kutuları bu sayfayı bir durum seçili şekilde açar.
  const [statusFilter, setStatusFilter] = useState(
    filterOptions.includes(location.state?.status) ? location.state.status : 'all'
  );

  
  // Tarihe göre sıralama: 'desc' = en yeni üstte, 'asc' = en eski üstte
  const [sortOrder, setSortOrder] = useState('desc');

  // Sayfa açılınca listeyi yükle.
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

  // Her durumda kaç reçete olduğu (filtre butonlarında gösterilir)
  const counts = { all: prescriptions.length };
  for (const prescription of prescriptions) {
    counts[prescription.status] = (counts[prescription.status] ?? 0) + 1;
  }

  // Arama yazısına ve seçili filtreye uyan satırlar
  const term = search.trim().toLowerCase();
  const visiblePrescriptions = prescriptions.filter((prescription) => {
    const matchesStatus = statusFilter === 'all' || prescription.status === statusFilter;
    const matchesSearch =
      term === '' ||
      String(prescription.id).includes(term) ||
      prescription.patient_reference.toLowerCase().includes(term);

    return matchesStatus && matchesSearch;
  });

  // Görünen satırları oluşturma tarihine göre sırala (tarih aynıysa id'ye göre)
  const sortedPrescriptions = [...visiblePrescriptions].sort((a, b) => {
    const difference = new Date(a.created_at) - new Date(b.created_at) || a.id - b.id;
    return sortOrder === 'asc' ? difference : -difference;
  });

  // "Date Created" başlığına tıklanınca en yeni / en eski arasında geçiş yap
  function toggleSortOrder() {
    setSortOrder((previous) => (previous === 'desc' ? 'asc' : 'desc'));
  }

  // "Clear filters" butonu: bütün reçeteleri tekrar göster
  function clearFilters() {
    setSearch('');
    setStatusFilter('all');
  }
  return (
    <section className="doctor-page">
      {/* Başlık ve "New prescription" butonu */}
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

      {/* Yükleniyor: gri yer tutucu satırlar */}
      {loading && <TableSkeleton />}

      {!loading && error && <p className="alert" role="alert">{error}</p>}

            {/* Doktorun hiç reçetesi yok */}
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
          {/* Arama kutusu ve durum filtre butonları */}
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
              // Arama veya filtreye uyan reçete yok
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
              // "responsive-table": küçük ekranlarda her satır bir karta dönüşür (bkz. doctor.css)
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
                      {/* data-label: küçük ekranlarda gösterilen sütun adı */}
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
                      {/* Detay sayfasını açar (Ekran 5) */}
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