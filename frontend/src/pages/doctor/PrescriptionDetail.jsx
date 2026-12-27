import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Calendar, FileText, Pencil, Pill, Plus, Send, Trash2, User } from 'lucide-react';
import Alert from '../../components/common/Alert.jsx';
import Button from '../../components/common/Button.jsx';
import Modal from '../../components/common/Modal.jsx';
import PageTitle from '../../components/doctor/PageTitle.jsx';
import StatusBadge from '../../components/doctor/StatusBadge.jsx';
import SuccessMessage from '../../components/doctor/SuccessMessage.jsx';
import prescriptionService from '../../services/prescriptionService.js';
import { formatDateTime } from '../../utils/formatDate.js';
import '../../styles/doctor.css';

/*
 * Ekran 5: Reçete detayı (/doctor/prescriptions/:id).
 * Bir reçeteyi ve ilaçlarını gösterir.
 * Edit / Submit / Delete butonları sadece durum "draft" iken görünür.
 */
export default function PrescriptionDetail() {
  const { id } = useParams();       // URL'deki reçete id'si
  const navigate = useNavigate();
  const location = useLocation();

  const [prescription, setPrescription] = useState(null); // sunucudan gelen veri
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');                 // sayfa yüklenemedi

  // Önceki sayfadan gelen mesaj (örneğin formdan gelen "Draft saved.")
  const [message, setMessage] = useState(location.state?.message ?? '');
  const [actionError, setActionError] = useState('');     // gönderme veya silme başarısız oldu
  const [busy, setBusy] = useState(false);                // bir buton işlemi sürüyor
  const [confirmDelete, setConfirmDelete] = useState(false); // silme penceresi açık mı?

  // Sayfa açılınca reçeteyi yükle.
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

  // "Submit to pharmacy" butonu: durumu draft'tan pending'e çevirir.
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

  // Penceredeki "Yes, delete" butonu: taslağı siler ve listeye döner.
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

  // --- Sayfada gösterilenler ---

  // Hâlâ yükleniyor
  if (loading) {
    return (
      <section className="doctor-page">
        <p>Loading prescription...</p>
      </section>
    );
  }

  // Yüklenemedi (bulunamadı veya başka bir doktora ait)
  if (error) {
    return (
      <section className="doctor-page">
        <Alert>{error}</Alert>
        <Link to="/doctor/prescriptions">Back to my prescriptions</Link>
      </section>
    );
  }

    // Sadece taslaklar değiştirilebilir. Gönderildikten sonra doktor değiştiremez.
  const isDraft = prescription.status === 'draft';

  return (
    <section className="doctor-page">
      {/* Başlık, listeye dönüş ve yeni reçete başlatma kısayolu */}
      <PageTitle
        icon={FileText}
        title={`Prescription #${prescription.id}`}
        subtitle={`Patient: ${prescription.patient_reference}`}
      >
        <div className="page-actions">
          <Link className="button button-secondary" to="/doctor/prescriptions">
            <ArrowLeft size={18} aria-hidden="true" />
            My prescriptions
          </Link>
          <Link className="button button-primary" to="/doctor/prescriptions/create">
            <Plus size={18} aria-hidden="true" />
            New prescription
          </Link>
        </div>
      </PageTitle>

      {/* Yeşil başarı mesajı ve kırmızı hata mesajı */}
      {message && (
        <SuccessMessage onClose={() => setMessage('')}>{message}</SuccessMessage>
      )}
      {actionError && <Alert>{actionError}</Alert>}

      {/* Özet kartı: hasta, durum, tarihler (2 x 2 ızgara) */}
      <dl className="prescription-meta card">
        <div className="meta-item">
          <dt>Patient reference</dt>
          <dd>
            <User size={20} className="muted-icon" aria-hidden="true" />
            {prescription.patient_reference}
          </dd>
        </div>
        <div className="meta-item">
          <dt>Status</dt>
          <dd>
            <StatusBadge status={prescription.status} />
          </dd>
        </div>
        <div className="meta-item">
          <dt>Created</dt>
          <dd>
            <Calendar size={20} className="muted-icon" aria-hidden="true" />
            {formatDateTime(prescription.created_at)}
          </dd>
        </div>
        <div className="meta-item">
          <dt>Last updated</dt>
          <dd>
            <Calendar size={20} className="muted-icon" aria-hidden="true" />
            {formatDateTime(prescription.updated_at)}
          </dd>
        </div>
      </dl>

      {/* İlaçlar kartı */}
      <div className="card">
        <h2 className="card-title">
          <Pill size={22} aria-hidden="true" />
          Medicines
        </h2>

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
                  <td>
                    <span className="cell-with-icon">
                      <Pill size={18} className="muted-icon" aria-hidden="true" />
                      <strong>{item.medicine_name}</strong>
                    </span>
                  </td>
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
      </div>

      {/* İşlem butonları (sadece taslaklarda) */}
      {isDraft && (
        <div className="detail-actions">
          <Link
            className="button button-secondary"
            to={`/doctor/prescriptions/${prescription.id}/edit`}
          >
            <Pencil size={18} aria-hidden="true" />
            Edit
          </Link>
          <Button className="button-primary" onClick={handleSubmitPrescription} disabled={busy}>
            <Send size={18} aria-hidden="true" />
            Submit to pharmacy
          </Button>
          <Button
            className="button-danger-outline"
            onClick={() => setConfirmDelete(true)}
            disabled={busy}
          >
            <Trash2 size={18} aria-hidden="true" />
            Delete
          </Button>
        </div>
      )}

      {/* Silme onay penceresi. "Delete" tıklanınca açılır.
          Silme sürerken (busy) kapatılamaz. */}
      <Modal
        isOpen={confirmDelete}
        title="Delete prescription"
        icon={
          <span className="modal-icon">
            <Trash2 size={30} aria-hidden="true" />
          </span>
        }
        onClose={busy ? undefined : () => setConfirmDelete(false)}
      >
        <p>Are you sure you want to delete this draft? This cannot be undone.</p>
        <div className="modal-actions">
          <Button
            className="button-secondary"
            onClick={() => setConfirmDelete(false)}
            disabled={busy}
          >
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