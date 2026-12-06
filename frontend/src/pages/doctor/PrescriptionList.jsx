import { useEffect, useState } from 'react';
import prescriptionService from '../../services/prescriptionService.js';
import '../../styles/doctor.css';

const statusLabels = {
  draft: 'Draft',
  pending: 'Pending',
  filled: 'Filled',
  cancelled: 'Cancelled',
};

export default function PrescriptionList() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
      <h1>My Prescriptions</h1>

      {loading && <p>Loading prescriptions...</p>}

      {!loading && error && (
        <p role="alert">{error}</p>
      )}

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
              <td>
                {statusLabels[prescription.status] ?? prescription.status}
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