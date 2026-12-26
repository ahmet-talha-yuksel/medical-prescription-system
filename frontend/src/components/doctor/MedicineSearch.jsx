import { useEffect, useState } from 'react';
import { Pill, RefreshCw, Search, X } from 'lucide-react';
import medicineService from '../../services/medicineService.js';

/**
 * Searchable medicine picker used in each prescription item.
 * Props:
 *  - id: unique id for the search input (label association)
 *  - selectedMedicine: { id, name, unit, stockQuantity } or null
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
    onSelect({
      id: medicine.id,
      name: medicine.name,
      unit: medicine.unit,
      stockQuantity: medicine.stock_quantity,
    });
    setQuery('');
    setResults([]);
  }

  // A medicine is already selected: show it as a chip with a "Change" button.
  if (selectedMedicine) {
    return (
      <div className="medicine-search medicine-selected">
        <span className="sr-only">Selected medicine:</span>
        <span className="medicine-chip">
          <Pill size={18} aria-hidden="true" />
          {selectedMedicine.name}
          {selectedMedicine.unit && ` (${selectedMedicine.unit})`}
        </span>
        <button
          type="button"
          className="button button-secondary button-small"
          onClick={() => onSelect(null)}
        >
          <RefreshCw size={16} aria-hidden="true" />
          Change
        </button>
      </div>
    );
  }

  // No medicine selected yet: show the search box and the results list.
  const visibleResults = canSearch ? results : [];

  return (
    <div className="medicine-search">
      <label htmlFor={id} className="sr-only">Search medicine</label>

      <div className="medicine-search-box">
        <Search size={18} aria-hidden="true" />
        <input
          id={id}
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search medicine (at least 2 letters)"
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            className="icon-button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {searching && <small className="search-status">Searching...</small>}
      {error && <small className="search-status" role="alert">{error}</small>}
      {canSearch && !searching && !error && visibleResults.length === 0 && (
        <small className="search-status">No medicines found.</small>
      )}

      {/* Dropdown with the search results */}
      {visibleResults.length > 0 && (
        <ul className="medicine-results">
          {visibleResults.map((medicine) => (
            <li key={medicine.id}>
              <button type="button" onClick={() => handleSelect(medicine)}>
                <Pill size={18} className="muted-icon" aria-hidden="true" />
                <span className="medicine-name">
                  {medicine.name} ({medicine.unit})
                </span>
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