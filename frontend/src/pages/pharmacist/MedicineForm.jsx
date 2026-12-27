import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Pill } from 'lucide-react';
import Alert from '../../components/common/Alert.jsx';
import Button from '../../components/common/Button.jsx';
import PageTitle from '../../components/doctor/PageTitle.jsx';
import medicineService from '../../services/medicineService.js';
import '../../styles/doctor.css';

/*
 * Screen 9: medicine form.
 *  - /pharmacist/inventory/new      -> add
 *  - /pharmacist/inventory/:id/edit -> edit
 */
export default function MedicineForm() {
  const { id } = useParams();
  const isEditMode = id !== undefined;
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', unit: 'box', stockQuantity: '0' });
  const [loading, setLoading] = useState(isEditMode);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Edit mode: fill the form with the saved medicine.
  useEffect(() => {
    if (!isEditMode) return;

    let active = true;

    async function loadMedicine() {
      try {
        const data = await medicineService.getById(id);
        if (active) {
          setForm({
            name: data.name,
            unit: data.unit,
            stockQuantity: String(data.stock_quantity),
          });
        }
      } catch (err) {
        if (active) setLoadError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadMedicine();

    return () => {
      active = false;
    };
  }, [id, isEditMode]);

  // One function for all inputs: the input's name tells which field changes.
  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);

    const data = { ...form, stockQuantity: Number(form.stockQuantity) };

    try {
      if (isEditMode) {
        await medicineService.update(id, data);
      } else {
        await medicineService.create(data);
      }
      navigate('/pharmacist/inventory', { state: { message: `${form.name} saved.` } });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  if (loading) {
    return <section className="doctor-page"><p>Loading medicine...</p></section>;
  }

  if (loadError) {
    return (
      <section className="doctor-page">
        <Alert>{loadError}</Alert>
        <Link to="/pharmacist/inventory">Back to inventory</Link>
      </section>
    );
  }

  return (
    <section className="doctor-page">
      <PageTitle icon={Pill} title={isEditMode ? 'Edit Medicine' : 'New Medicine'} />

      {error && <Alert>{error}</Alert>}

      <form className="prescription-form card" onSubmit={handleSubmit}>
        <div className="prescription-field">
          <label htmlFor="name">Medicine name</label>
          <input
            id="name"
            name="name"
            type="text"
            value={form.name}
            onChange={handleChange}
            maxLength={150}
            required
          />
        </div>

        <div className="prescription-field">
          <label htmlFor="unit">Unit</label>
          <input
            id="unit"
            name="unit"
            type="text"
            value={form.unit}
            onChange={handleChange}
            maxLength={30}
            required
          />
        </div>

        <div className="prescription-field">
          <label htmlFor="stockQuantity">Stock quantity</label>
          <input
            id="stockQuantity"
            name="stockQuantity"
            type="number"
            min="0"
            step="1"
            value={form.stockQuantity}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-footer">
          <Button type="submit" className="button-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
          <Link className="button button-secondary" to="/pharmacist/inventory">Cancel</Link>
        </div>
      </form>
    </section>
  );
}
