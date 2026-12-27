import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, FileText } from 'lucide-react';
import Alert from '../../components/common/Alert.jsx';
import Button from '../../components/common/Button.jsx';
import PageTitle from '../../components/doctor/PageTitle.jsx';
import StatusBadge from '../../components/doctor/StatusBadge.jsx';
import SuccessMessage from '../../components/doctor/SuccessMessage.jsx';
import pharmacistService from '../../services/pharmacistService.js';
import '../../styles/doctor.css';

// Screen 7: compare with stock, approve and fill (/pharmacist/fulfillment/:id).
export default function PrescriptionFulfillment() {
  const { id } = useParams();

  const [prescription, setPrescription] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadPrescription() {
      try {
        const data = await pharmacistService.getById(id);
        if (active) setPrescription(data);
      } catch (err) {
        if (active) setLoadError(err.message);
      }
    }

    loadPrescription();

    return () => {
      active = false;
    };
  }, [id]);

  // Runs "approve" or "fill", then loads the new status and stock.
  async function runAction(action, successText) {
    setBusy(true);
    setMessage('');
    setActionError('');

    try {
      await action(id);
      setPrescription(await pharmacistService.getById(id));
      setMessage(successText);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loadError) {
    return (
      <section className="doctor-page">
        <Alert>{loadError}</Alert>
        <Link to="/pharmacist/fulfillment">Back to waiting prescriptions</Link>
      </section>
    );
  }

  if (!prescription) {
    return <section className="doctor-page"><p>Loading prescription...</p></section>;
  }

  const { status, items } = prescription;
  const isFilled = status === 'filled';
  const hasShortage = items.some((item) => item.stock_quantity < item.quantity);

  return (
    <section className="doctor-page">
      {/* Title with the status, and the way back to the waiting list */}
      <PageTitle
        icon={FileText}
        title={`Prescription #${prescription.id}`}
        subtitle={`Patient: ${prescription.patient_reference}`}
      >
        <div className="page-actions">
          <StatusBadge status={status} />
          <Link className="button button-secondary" to="/pharmacist/fulfillment">
            <ArrowLeft size={18} aria-hidden="true" />
            Waiting prescriptions
          </Link>
        </div>
      </PageTitle>

      {message && <SuccessMessage onClose={() => setMessage('')}>{message}</SuccessMessage>}
      {actionError && <Alert>{actionError}</Alert>}

      <div className="prescription-table-wrapper">
        <table className="prescription-table">
          <thead>
            <tr>
              <th scope="col">Medicine</th>
              <th scope="col">Dosage</th>
              <th scope="col">Requested</th>
              <th scope="col">In stock</th>
              {!isFilled && <th scope="col">Check</th>}
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const missing = item.quantity - item.stock_quantity;

              return (
                <tr key={item.medicine_id}>
                  <td>{item.name}</td>
                  <td>{item.dosage}</td>
                  <td>{item.quantity} {item.unit}</td>
                  <td>{item.stock_quantity} {item.unit}</td>
                  {!isFilled && (
                    <td>
                      {missing > 0 ? (
                        <span className="status-badge status-cancelled">{missing} missing</span>
                      ) : (
                        <span className="status-badge status-approved">Enough</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="detail-actions" style={{ marginTop: 20 }}>
        {status === 'pending' && (
          <Button
            className="button-primary"
            disabled={busy}
            onClick={() => runAction(pharmacistService.approve, 'Prescription approved.')}
          >
            Approve
          </Button>
        )}
        {status === 'approved' && (
          <Button
            className="button-primary"
            disabled={busy || hasShortage}
            onClick={() => runAction(pharmacistService.fill, 'Prescription filled. Stock updated.')}
          >
            Fill prescription
          </Button>
        )}
      </div>
    </section>
  );
}
