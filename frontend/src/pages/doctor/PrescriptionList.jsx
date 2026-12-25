import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import prescriptionService from '../../services/prescriptionService.js';
import { statusLabels } from '../../utils/prescriptionStatus.js';
import '../../styles/doctor.css';

/*
 * Screen 3: "My Prescriptions" list (/doctor/prescriptions).
 * Shows only the prescriptions of the signed-in doctor (the backend filters them).
 */
export default function PrescriptionList() {
  // Message from the previous page (for example after deleting a draft)
  const location = useLocation();
  const message = location.state?.message;

  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  return (
    <section className="doctor-page">
      {/* Title and "New prescription" button */}
      <div className="page-header">
        <h1>My Prescriptions</h1>
        <Link className="button" to="/doctor/prescriptions/create">
          + New prescription
        </Link>
      </div>

      {message && <p className="success-message" role="status">{message}</p>}

      {/* Loading -> error -> empty list -> table */}
      {loading && <p>Loading prescriptions...</p>}

      {!loading && error && <p role="alert">{error}</p>}

      {!loading && !error && (
        prescriptions.length === 0 ? (
          <p>No prescriptions found.</p>
        ) : (
          <div className="prescription-table-wrapper">
            <table className="prescription-table">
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
                {prescriptions.map((prescription) => (
                  <tr key={prescription.id}>
                    <td>{prescription.id}</td>
                    <td>{prescription.patient_reference}</td>
                    <td>
                      {new Date(prescription.created_at).toLocaleDateString('en-GB')}
                    </td>
                    {/* Colored status badge (colors are in doctor.css) */}
                    <td>
                      <span className={`status-badge status-${prescription.status}`}>
                        {statusLabels[prescription.status] ?? prescription.status}
                      </span>
                    </td>
                    {/* Opens the detail page (Screen 5) */}
                    <td>
                      <Link to={`/doctor/prescriptions/${prescription.id}`}>View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </section>
  );
}