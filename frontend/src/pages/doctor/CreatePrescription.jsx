import { useState } from 'react';
import '../../styles/doctor.css';

export default function CreatePrescription() {
  const [patientReference, setPatientReference] = useState('');

  const [items, setItems] = useState([]);

  function addItem() {
    const newItem = {
      clientId: crypto.randomUUID(),
      medicineId: null,
      dosage: '',
      quantity: '1',
      instructions: '',
    };

    setItems((previous) => [...previous, newItem]);
  }

  function updateItem(clientId, field, value) {
    setItems((previous) =>
      previous.map((item) =>
        item.clientId === clientId
          ? { ...item, [field]: value }
          : item
      )
    );
  }

  function removeItem(clientId) {
    setItems((previous) =>
      previous.filter((item) => item.clientId !== clientId)
    );
  }

  function handleSubmit(event) {
    event.preventDefault();
  }

  return (
    <section className="doctor-page">
      <h1>New Prescription</h1>
      <h2>Medicines</h2>

      {items.length === 0 && (
        <p>No medicines added yet.</p>
      )}

      {items.map((item, index) => (
        <fieldset className="prescription-item" key={item.clientId}>
          <legend>Medicine {index + 1}</legend>

          <p>No medicine selected.</p>

          <div className="prescription-field">
            <label htmlFor={`dosage-${item.clientId}`}>
              Dosage
            </label>
            <input
              id={`dosage-${item.clientId}`}
              type="text"
              value={item.dosage}
              onChange={(event) =>
                updateItem(item.clientId, 'dosage', event.target.value)
              }
              maxLength={100}
              required
            />
          </div>

          <div className="prescription-field">
            <label htmlFor={`quantity-${item.clientId}`}>
              Quantity
            </label>
            <input
              id={`quantity-${item.clientId}`}
              type="number"
              min="1"
              step="1"
              value={item.quantity}
              onChange={(event) =>
                updateItem(item.clientId, 'quantity', event.target.value)
              }
              required
            />
          </div>

          <div className="prescription-field">
            <label htmlFor={`instructions-${item.clientId}`}>
              Usage instructions
            </label>
            <textarea
              id={`instructions-${item.clientId}`}
              rows={3}
              value={item.instructions}
              onChange={(event) =>
                updateItem(item.clientId, 'instructions', event.target.value)
              }
            />
          </div>

          <button
            type="button"
            onClick={() => removeItem(item.clientId)}
          >
            Remove medicine
          </button>
        </fieldset>
      ))}

      <button type="button" onClick={addItem}>
        Add medicine
      </button>
      <form className="prescription-form" onSubmit={handleSubmit}>
        <div className="prescription-field">
          <label htmlFor="patient-reference">
            Patient reference
          </label>

          <input
            id="patient-reference"
            name="patientReference"
            type="text"
            value={patientReference}
            onChange={(event) => setPatientReference(event.target.value)}
            maxLength={100}
            required
            aria-describedby="patient-reference-help"
          />

          <small id="patient-reference-help">
            Enter the reference code that identifies the patient.
          </small>
        </div>
      </form>
    </section>
  );
}
