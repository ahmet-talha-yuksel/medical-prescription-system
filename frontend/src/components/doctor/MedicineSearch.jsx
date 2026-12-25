import { useEffect, useState } from 'react';
import medicineService from '../../services/medicineService.js';

/**
 * Searchable medicine picker used in each prescription item.
 * Props:
 *  - id: unique id for the search input (label association)
 *  - selectedMedicine: { id, name, unit } or null
 *  - onSelect: called with the chosen medicine, or null to clear the selection
 */
export default function MedicineSearch({ id, selectedMedicine, onSelect }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');

  // Search starts only after at least 2 letters.
  const term = query.trim();
  const canSearch = term.length >= 2;

  // Calls GET /api/medicines?search=... while the user types.
  useEffect(() => {
    if (!canSearch) return;

    let active = true;

    // Wait until the user stops typing before calling the API.
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const data = await medicineService.search(term);
        if (active) {
          setResults(Array.isArray(data) ? data : []);
          setError('');
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setSearching(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
      setSearching(false);
    };
  }, [term, canSearch]);

  // The user clicked a result. Send it to the form and clear the search box.
  // (Server fields use snake_case: stock_quantity. Our form uses camelCase: stockQuantity.)
  function handleSelect(medicine) {
    onSelect({ id: medicine.id, name: medicine.name, unit: medicine.unit,stockQuantity: medicine.stock_quantity, });
    setQuery('');
    setResults([]);
  }

  // A medicine is already selected: show its name and a "Change" button.
  if (selectedMedicine) {
    return (
      <div className="prescription-field">
        <span className="field-label">Medicine</span>
        <div className="medicine-selected">
          <span>
            {selectedMedicine.name}
            {selectedMedicine.unit && ` (${selectedMedicine.unit})`}
          </span>
          <button type="button" onClick={() => onSelect(null)}>
            Change
          </button>
        </div>
      </div>
    );
  }

  // No medicine selected yet: show the search box and the results list.
  const visibleResults = canSearch ? results : [];

  return (
    <div className="prescription-field">
      <label htmlFor={id}>Medicine</label>
      <input
        id={id}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Type at least 2 letters to search"
        autoComplete="off"
      />

      {searching && <small>Searching...</small>}
      {error && <small role="alert">{error}</small>}
      {canSearch && !searching && !error && visibleResults.length === 0 && (
        <small>No medicines found.</small>
      )}

      {visibleResults.length > 0 && (
        <ul className="medicine-results">
          {visibleResults.map((medicine) => (
            <li key={medicine.id}>
              <button type="button" onClick={() => handleSelect(medicine)}>
                {medicine.name}
                <span className="medicine-stock">
                  Stock: {medicine.stock_quantity} {medicine.unit}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
