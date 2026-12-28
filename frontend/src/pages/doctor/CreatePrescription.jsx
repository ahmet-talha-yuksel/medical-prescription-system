import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft, FilePen, FilePlus2, Plus, Save, Send, Trash2, TriangleAlert } from 'lucide-react';
import Alert from '../../components/common/Alert.jsx';
import Button from '../../components/common/Button.jsx';
import MedicineSearch from '../../components/doctor/MedicineSearch.jsx';
import PageTitle from '../../components/doctor/PageTitle.jsx';
import prescriptionService from '../../services/prescriptionService.js';
import '../../styles/doctor.css';

/*
 * Ekran 4: Reçete formu.
 * Aynı sayfa iki iş için kullanılır:
 *  - /doctor/prescriptions/create   -> yeni reçete oluşturma
 *  - /doctor/prescriptions/:id/edit -> mevcut bir taslağı düzenleme
 */

// Form için boş bir ilaç satırı döndürür.
// clientId sadece React'in key'i için kullanılır; sunucuya hiç gönderilmez.
function createEmptyItem() {
  return {
    clientId: crypto.randomUUID(),
    medicine: null,
    dosage: '',
    quantity: '1',
    instructions: '',
  };
}

// Formu göndermeden önce kontrol eder.
// Hata mesajı döndürür; her şey doğruysa boş metin döndürür.
// (Backend aynı kuralları tekrar kontrol eder; bu sadece hızlı bir mesaj vermek için.)
function validateForm(patientReference, items) {
  if (patientReference.trim().length === 0) {
    return 'Patient reference is required.';
  }
  if (items.length === 0) {
    return 'Add at least one medicine.';
  }

  const seen = new Set();

  for (const [index, item] of items.entries()) {
    const label = `Medicine ${index + 1}`;

    if (!item.medicine) {
      return `${label}: please select a medicine.`;
    }
    if (seen.has(item.medicine.id)) {
      return `${label}: this medicine is already in the prescription.`;
    }
    seen.add(item.medicine.id);

    if (item.dosage.trim().length === 0) {
      return `${label}: dosage is required.`;
    }

    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return `${label}: quantity must be a positive whole number.`;
    }
  }

  return '';
}

// Form verisini backend'in beklediği JSON gövdesine çevirir.
// Miktar sayıya çevrilir, boş talimat null olur.
function toRequestBody(patientReference, items) {
  return {
    patientReference: patientReference.trim(),
    items: items.map((item) => ({
      medicineId: item.medicine.id,
      dosage: item.dosage.trim(),
      quantity: Number(item.quantity),
      instructions: item.instructions.trim() === '' ? null : item.instructions.trim(),
    })),
  };
}

export default function CreatePrescription() {
  // URL'de id varsa mevcut bir taslağı düzenliyoruz.
  const { id } = useParams();
  const isEditMode = id !== undefined;
  const navigate = useNavigate();

  // --- Form verileri ---
  // "My Patients" -> "New" ile gelindiyse hasta referansı dolu gelir.
  const location = useLocation();
  const [patientReference, setPatientReference] = useState(
    isEditMode ? '' : (location.state?.patientReference ?? '')
  );
  const [items, setItems] = useState(() => [createEmptyItem()]);

  // --- Sayfa durumu ---
  const [loading, setLoading] = useState(isEditMode); // taslak yükleniyor (sadece düzenleme modu)
  const [loadError, setLoadError] = useState('');     // taslak yüklenemedi
  const [saving, setSaving] = useState(false);        // kaydetme isteği sürüyor
  const [error, setError] = useState('');             // formun üstünde gösterilen doğrulama veya kaydetme hatası

  // Düzenleme modu: taslağı sunucudan yükle ve formu doldur.
  useEffect(() => {
    if (!isEditMode) return;

    let active = true;

    async function loadPrescription() {
      try {
        const data = await prescriptionService.getById(id);

        if (data.status !== 'draft') {
          throw new Error('Only draft prescriptions can be edited.');
        }

        if (active) {
          setPatientReference(data.patient_reference);
          setItems(
            data.items.map((item) => ({
              clientId: crypto.randomUUID(),
              medicine: {
                id: item.medicine_id,
                name: item.medicine_name,
                unit: item.unit,
                stockQuantity: item.stock_quantity,
              },
              dosage: item.dosage,
              quantity: String(item.quantity),
              instructions: item.instructions ?? '',
            }))
          );
        }
      } catch (err) {
        if (active) setLoadError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPrescription();

    // Kullanıcı yükleme bitmeden sayfadan çıkarsa sonucu yok say.
    return () => {
      active = false;
    };
  }, [id, isEditMode]);

  // --- İlaç satırı yardımcıları ---

  // "Add medicine" butonu: yeni boş bir satır ekler.
  function addItem() {
    setItems((previous) => [...previous, createEmptyItem()]);
  }

  // Bir satırın tek bir alanını değiştirir (ilaç, dozaj, miktar veya talimat).
  function updateItem(clientId, field, value) {
    setItems((previous) =>
      previous.map((item) =>
        item.clientId === clientId ? { ...item, [field]: value } : item
      )
    );
  }

  // "Remove medicine" butonu: bir satırı siler.
  function removeItem(clientId) {
    setItems((previous) => previous.filter((item) => item.clientId !== clientId));
  }

  // "Save draft" veya "Save and submit" tıklanınca çalışır.
  // Adımlar: 1) formu kontrol et, 2) taslağı kaydet, 3) istendiyse gönder,
  //          4) mesajla detay sayfasına git.
  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    // Hangi butona tıklandı? ("draft" veya "submit")
    const shouldSubmit = event.nativeEvent.submitter?.value === 'submit';

    // 1) Formu kontrol et
    const validationError = validateForm(patientReference, items);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);

    // 2) Kaydet: yeni taslak oluştur veya mevcut taslağı güncelle
    let saved;
    try {
      const body = toRequestBody(patientReference, items);
      saved = isEditMode
        ? await prescriptionService.update(id, body)
        : await prescriptionService.create(body);
    } catch (err) {
      setError(err.message);
      setSaving(false);
      return;
    }

    // 3) Eczaneye gönder (sadece "Save and submit" için).
    // Bu adım başarısız olsa da taslak kaydedilmiştir; yine detay sayfasına gidilir.
    // Böylece kullanıcı aynı reçeteyi iki kez oluşturmaz.
    let message = 'Draft saved.';

    if (shouldSubmit) {
      try {
        await prescriptionService.submit(saved.id);
        message = 'Prescription submitted to the pharmacy.';
      } catch (err) {
        message = `Draft saved, but it could not be submitted: ${err.message}`;
      }
    }

    // 4) Go to the detail page. The message is shown there in a success message.
    navigate(`/doctor/prescriptions/${saved.id}`, { state: { message } });
  }

  // --- Sayfada gösterilenler ---

  // Düzenleme modu: taslak hâlâ yükleniyor
  if (loading) {
    return (
      <section className="doctor-page">
        <p>Loading prescription...</p>
      </section>
    );
  }

  // Düzenleme modu: taslak yüklenemedi (bulunamadı veya artık taslak değil)
  if (loadError) {
    return (
      <section className="doctor-page">
        <Alert>{loadError}</Alert>
        <Link to="/doctor/prescriptions">Back to my prescriptions</Link>
      </section>
    );
  }

    // Form
  return (
    <section className="doctor-page">
      <PageTitle
        icon={isEditMode ? FilePen : FilePlus2}
        title={isEditMode ? `Edit Prescription #${id}` : 'New Prescription'}
        subtitle={
          isEditMode
            ? 'Change the draft, then save it or send it to the pharmacy.'
            : 'Add the patient and the medicines, then save a draft or send it to the pharmacy.'
        }
      >
        {/* Listeye geri dönüş (eski breadcrumb yerine) */}
        <Link className="button button-secondary" to="/doctor/prescriptions">
          <ArrowLeft size={18} aria-hidden="true" />
          My prescriptions
        </Link>
      </PageTitle>

      {/* Hata mesajı (doğrulama veya sunucu hatası) */}
      {error && <Alert>{error}</Alert>}

      <form className="prescription-form card" onSubmit={handleSubmit}>
        {/* Hasta referansı alanı */}
        <div className="prescription-field patient-field">
          <label htmlFor="patient-reference">
            Patient reference
            <span className="required" aria-hidden="true">*</span>
          </label>
          <input
            id="patient-reference"
            name="patientReference"
            type="text"
            value={patientReference}
            onChange={(event) => setPatientReference(event.target.value)}
            placeholder="e.g. PT-2041"
            maxLength={100}
            required
            aria-describedby="patient-reference-help"
          />
          <small id="patient-reference-help">
            Enter the reference code that identifies the patient.
          </small>
        </div>

        <hr className="form-divider" />

        {/* İlaç listesi: her ilaç için bir kart (fieldset) */}
        <h2 className="section-title">Medicines</h2>

        {items.length === 0 && <p className="empty-state">No medicines added yet.</p>}

        {items.map((item, index) => (
          <fieldset className="prescription-item" key={item.clientId}>
            <legend className="sr-only">Medicine {index + 1}</legend>

            {/* Üst satır: numara, ilaç arama / seçili ilaç, silme butonu */}
            <div className="item-header">
              <span className="item-number" aria-hidden="true">{index + 1}</span>

              {/* İlaç arama kutusu (bkz. components/doctor/MedicineSearch.jsx) */}
              <MedicineSearch
                id={`medicine-${item.clientId}`}
                selectedMedicine={item.medicine}
                onSelect={(medicine) => updateItem(item.clientId, 'medicine', medicine)}
              />

              <button
                type="button"
                className="button button-danger-outline button-small remove-button"
                onClick={() => removeItem(item.clientId)}
              >
                <Trash2 size={16} aria-hidden="true" />
                Remove medicine
              </button>
            </div>

            {/* Alanlar: dozaj ve miktar yan yana, talimat altta */}
            <div className="item-fields">
              <div className="prescription-field">
                <label htmlFor={`dosage-${item.clientId}`}>
                  Dosage
                  <span className="required" aria-hidden="true">*</span>
                </label>
                <input
                  id={`dosage-${item.clientId}`}
                  type="text"
                  value={item.dosage}
                  onChange={(event) => updateItem(item.clientId, 'dosage', event.target.value)}
                  placeholder="e.g. 1 tablet twice a day"
                  maxLength={100}
                  required
                />
              </div>

              <div className="prescription-field">
                <label htmlFor={`quantity-${item.clientId}`}>
                  Quantity{item.medicine?.unit && ` (${item.medicine.unit})`}
                  <span className="required" aria-hidden="true">*</span>
                </label>
                <input
                  id={`quantity-${item.clientId}`}
                  type="number"
                  min="1"
                  step="1"
                  value={item.quantity}
                  onChange={(event) => updateItem(item.clientId, 'quantity', event.target.value)}
                  required
                />
              </div>

              <div className="prescription-field full-width">
                <label htmlFor={`instructions-${item.clientId}`}>Usage instructions</label>
                <textarea
                  id={`instructions-${item.clientId}`}
                  rows={3}
                  maxLength={1000}
                  value={item.instructions}
                  onChange={(event) => updateItem(item.clientId, 'instructions', event.target.value)}
                />
              </div>

              {/* Stok uyarısı: miktar stoktan fazlaysa gösterilir.
                  Kaydetmeyi engellemez; stoğu daha sonra eczacı kontrol eder. */}
              {item.medicine && Number(item.quantity) > item.medicine.stockQuantity && (
                <p className="stock-warning full-width" role="status">
                  <TriangleAlert size={18} aria-hidden="true" />
                  Only {item.medicine.stockQuantity} {item.medicine.unit} in stock.
                  The pharmacy may not be able to fill this right away.
                </p>
              )}
            </div>
          </fieldset>
        ))}

        <button
          type="button"
          className="button button-outline add-medicine-button"
          onClick={addItem}
        >
          <Plus size={18} aria-hidden="true" />
          Add medicine
        </button>

        {/* Alt butonlar. İkisi de submit butonu; handleSubmit hangisine
            tıklandığını value değerinden ("draft" / "submit") anlar. */}
        <div className="form-footer">
          <Button
            type="submit"
            name="action"
            value="draft"
            className="button-secondary"
            disabled={saving}
          >
            <Save size={18} aria-hidden="true" />
            {saving ? 'Saving...' : 'Save draft'}
          </Button>
          <Button
            type="submit"
            name="action"
            value="submit"
            className="button-primary"
            disabled={saving}
          >
            <Send size={18} aria-hidden="true" />
            Save and submit
          </Button>
          <Link
            className="button button-secondary"
            to={isEditMode ? `/doctor/prescriptions/${id}` : '/doctor/prescriptions'}
          >
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}