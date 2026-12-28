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
 * Screen 4: Prescription form.
 * The same page is used for two things:
 *  - /doctor/prescriptions/create   -> create a new prescription
 *  - /doctor/prescriptions/:id/edit -> edit an existing draft
 */

// Returns one empty medicine row for the form.
// clientId is only used by React as a key; it is never sent to the server.
function createEmptyItem() {
  return {
    clientId: crypto.randomUUID(),
    medicine: null,
    dosage: '',
    quantity: '1',
    instructions: '',
  };
}

// Checks the form before it is sent.
// Returns an error message, or an empty string if everything is OK.
// (The backend checks the same rules again, so this is only for a faster message.)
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

// Converts the form state into the JSON body the backend expects.
// Quantity becomes a number, and empty instructions become null.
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
  // If the URL has an id, we are editing an existing draft.
  const { id } = useParams();
  const isEditMode = id !== undefined;
  const navigate = useNavigate();

  // --- Form data ---
  // Coming from "My Patients" -> "New": the patient reference is filled in.
  const location = useLocation();
  const [patientReference, setPatientReference] = useState(
    isEditMode ? '' : (location.state?.patientReference ?? '')
  );
  const [items, setItems] = useState(() => [createEmptyItem()]);

  // --- Page state ---
  const [loading, setLoading] = useState(isEditMode); // loading the draft (edit mode only)
  const [loadError, setLoadError] = useState('');     // the draft could not be loaded
  const [saving, setSaving] = useState(false);        // a save request is running
  const [error, setError] = useState('');             // validation or save error shown above the form

  // Edit mode: load the draft from the server and fill the form with it.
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

    // If the user leaves the page before loading ends, ignore the result.
    return () => {
      active = false;
    };
  }, [id, isEditMode]);

  // --- Medicine row helpers ---

  // "Add medicine" button: adds a new empty row.
  function addItem() {
    setItems((previous) => [...previous, createEmptyItem()]);
  }

  // Changes one field (medicine, dosage, quantity or instructions) of one row.
  function updateItem(clientId, field, value) {
    setItems((previous) =>
      previous.map((item) =>
        item.clientId === clientId ? { ...item, [field]: value } : item
      )
    );
  }

  // "Remove medicine" button: deletes one row.
  function removeItem(clientId) {
    setItems((previous) => previous.filter((item) => item.clientId !== clientId));
  }

  // Runs when "Save draft" or "Save and submit" is clicked.
  // Steps: 1) check the form, 2) save the draft, 3) submit it if asked,
  //        4) go to the detail page with a message.
  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    // Which button was clicked? ("draft" or "submit")
    const shouldSubmit = event.nativeEvent.submitter?.value === 'submit';

    // 1) Check the form
    const validationError = validateForm(patientReference, items);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);

    // 2) Save: create a new draft, or update the existing one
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

    // 3) Submit to the pharmacy (only for "Save and submit").
    // If this fails, the draft is already saved, so we still go to the detail page.
    // This stops the user from creating the same prescription twice.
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

  // --- What the page shows ---

  // Edit mode: still loading the draft
  if (loading) {
    return (
      <section className="doctor-page">
        <p>Loading prescription...</p>
      </section>
    );
  }

  // Edit mode: the draft could not be loaded (not found, or not a draft anymore)
  if (loadError) {
    return (
      <section className="doctor-page">
        <Alert>{loadError}</Alert>
        <Link to="/doctor/prescriptions">Back to my prescriptions</Link>
      </section>
    );
  }

    // The form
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
        {/* Way back to the list (replaces the old breadcrumb) */}
        <Link className="button button-secondary" to="/doctor/prescriptions">
          <ArrowLeft size={18} aria-hidden="true" />
          My prescriptions
        </Link>
      </PageTitle>

      {/* Error message (validation or server error) */}
      {error && <Alert>{error}</Alert>}

      <form className="prescription-form card" onSubmit={handleSubmit}>
        {/* Patient reference field */}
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

        {/* Medicine list: one card (fieldset) per medicine */}
        <h2 className="section-title">Medicines</h2>

        {items.length === 0 && <p className="empty-state">No medicines added yet.</p>}

        {items.map((item, index) => (
          <fieldset className="prescription-item" key={item.clientId}>
            <legend className="sr-only">Medicine {index + 1}</legend>

            {/* Top row: number, medicine search / selected medicine, remove button */}
            <div className="item-header">
              <span className="item-number" aria-hidden="true">{index + 1}</span>

              {/* Medicine search box (see components/doctor/MedicineSearch.jsx) */}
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

            {/* Fields: dosage and quantity side by side, instructions below */}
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

              {/* Stock warning: shown when quantity is more than the stock.
                  It does not block saving; the pharmacist checks stock later. */}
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

        {/* Bottom buttons. Both are submit buttons; handleSubmit reads
            their value ("draft" / "submit") to know which one was clicked. */}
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