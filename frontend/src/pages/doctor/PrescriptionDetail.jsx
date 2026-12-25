import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import Alert from '../../components/common/Alert.jsx';
import Button from '../../components/common/Button.jsx';
import Modal from '../../components/common/Modal.jsx';
import prescriptionService from '../../services/prescriptionService.js';
import { statusLabels } from '../../utils/prescriptionStatus.js';
import '../../styles/doctor.css';

/*
 * Screen 5: Prescription detail (/doctor/prescriptions/:id).
 * Shows one prescription and its medicines.
 * Edit / Submit / Delete buttons are shown only when the status is "draft".
 */
export default function PrescriptionDetail() {
  const { id } = useParams();       // prescription id from the URL
  const navigate = useNavigate();
  const location = useLocation();

  const [prescription, setPrescription] = useState(null); // data from the server
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');                 // page could not be loaded

  // Message from the previous page (for example "Draft saved." from the form)
  const [message, setMessage] = useState(location.state?.message ?? '');
  const [actionError, setActionError] = useState('');     // submit or delete failed
  const [busy, setBusy] = useState(false);                // a button action is running
  const [confirmDelete, setConfirmDelete] = useState(false); // is the delete popup open?

  // Load the prescription when the page opens.
  useEffect(() => {
    let active = true;

    async function loadPrescription() {
      try {
        const data = await prescriptionService.getById(id);
        if (active) setPrescription(data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPrescription();

    return () => {
      active = false;
    };
  }, [id]);

  // "Submit to pharmacy" button: changes the status from draft to pending.
  async function handleSubmitPrescription() {
    setBusy(true);
    setActionError('');
    setMessage('');

    try {
      await prescriptionService.submit(id);
      setPrescription((previous) => ({ ...previous, status: 'pending' }));
      setMessage('Prescription submitted to the pharmacy.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // "Yes, delete" button in the popup: deletes the draft and goes back to the list.
  async function handleDelete() {
    setBusy(true);
    setActionError('');

    try {
      await prescriptionService.remove(id);
      navigate('/doctor/prescriptions', {
        state: { message: 'Draft prescription deleted.' },
      });
    } catch (err) {
      setActionError(err.message);
      setConfirmDelete(false);
      setBusy(false);
    }
  }

  // --- What the page shows ---

  // Still loading
  if (loading) {
    return (
      <section className="doctor-page">
        <p>Loading prescription...</p>
      </section>
    );
  }

  // Could not load (not found, or it belongs to another doctor)
  if (error) {
    return (
      <section className="doctor-page">
        <Alert>{error}</Alert>
        <Link to="/doctor/prescriptions">Back to my prescriptions</Link>
      </section>
    );
  }

  // Only drafts can be changed. After submit, the doctor cannot change it.
  const isDraft = prescription.status === 'draft';

  return (
    <section className="doctor-page">
      <Link to="/doctor/prescriptions">← Back to my prescriptions</Link>

      <h1>Prescription #{prescription.id}</h1>

      {/* Green success message and red error message */}
      {message && <p className="success-message" role="status">{message}</p>}
      {actionError && <Alert>{actionError}</Alert>}

      {/* Summary: patient, status, dates */}
      <dl className="prescription-meta">
        <dt>Patient reference</dt>
        <dd>{prescription.patient_reference}</dd>

        <dt>Status</dt>
        <dd>
          <span className={`status-badge status-${prescription.status}`}>
            {statusLabels[prescription.status] ?? prescription.status}
          </span>
        </dd>

        <dt>Created</dt>
        <dd>{new Date(prescription.created_at).toLocaleString('en-GB')}</dd>

        <dt>Last updated</dt>
        <dd>{new Date(prescription.updated_at).toLocaleString('en-GB')}</dd>
      </dl>

      {/* Medicines table */}
      <h2>Medicines</h2>

      <div className="prescription-table-wrapper">
        <table className="prescription-table">
          <thead>
            <tr>
              <th scope="col">Medicine</th>
              <th scope="col">Dosage</th>
              <th scope="col">Quantity</th>
              <th scope="col">Instructions</th>
            </tr>
          </thead>
          <tbody>
            {prescription.items.map((item) => (
              <tr key={item.medicine_id}>
                <td>{item.medicine_name}</td>
                <td>{item.dosage}</td>
                <td>
                  {item.quantity} {item.unit}
                </td>
                <td>{item.instructions || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Action buttons (drafts only) */}
      {isDraft && (
        <div className="prescription-actions">
          <Link className="button" to={`/doctor/prescriptions/${prescription.id}/edit`}>
            Edit
          </Link>
          <Button onClick={handleSubmitPrescription} disabled={busy}>
            Submit to pharmacy
          </Button>
          <Button className="button-danger" onClick={() => setConfirmDelete(true)} disabled={busy}>
            Delete
          </Button>
        </div>
      )}

      {/* Delete confirmation popup. Opens when "Delete" is clicked. */}
      <Modal isOpen={confirmDelete} title="Delete prescription">
        <p>Are you sure you want to delete this draft? This cannot be undone.</p>
        <div className="prescription-actions">
          <Button onClick={() => setConfirmDelete(false)} disabled={busy}>
            Cancel
          </Button>
          <Button className="button-danger" onClick={handleDelete} disabled={busy}>
            {busy ? 'Deleting...' : 'Yes, delete'}
          </Button>
        </div>
      </Modal>
    </section>
  );
}