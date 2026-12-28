import { useEffect, useState } from 'react';
import { Pill, RefreshCw, Search, X } from 'lucide-react';
import medicineService from '../../services/medicineService.js';

/**
 * Her reçete kaleminde kullanılan aranabilir ilaç seçici.
 * Props:
 *  - id: arama kutusunun benzersiz id'si (label bağlantısı için)
 *  - selectedMedicine: { id, name, unit, stockQuantity } veya null
 *  - onSelect: seçilen ilaçla çağrılır; seçimi temizlemek için null ile çağrılır
 */
export default function MedicineSearch({ id, selectedMedicine, onSelect }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');

  // Arama en az 2 harf yazıldıktan sonra başlar.
  const term = query.trim();
  const canSearch = term.length >= 2;

  // Kullanıcı yazarken GET /api/medicines?search=... isteğini atar.
  useEffect(() => {
    if (!canSearch) return;

    let active = true;

    // API'yi çağırmadan önce kullanıcının yazmayı bırakmasını bekle.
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

  // Kullanıcı bir sonuca tıkladı. Onu forma gönder ve arama kutusunu temizle.
  // (Sunucu alanları snake_case kullanır: stock_quantity. Formumuz camelCase kullanır: stockQuantity.)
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

  // Bir ilaç zaten seçili: onu "Change" butonlu bir etiket olarak göster.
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

  // Henüz ilaç seçilmedi: arama kutusunu ve sonuç listesini göster.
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

      {/* Arama sonuçlarının açılır listesi */}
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