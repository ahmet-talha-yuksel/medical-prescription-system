import { useEffect, useState } from 'react';
import medicineService from '../services/medicineService.js';

// Custom hook: loads the medicine list every time the search text changes.
export default function useMedicines(search) {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadMedicines() {
      try {
        const data = await medicineService.search(search);
        if (active) {
          setMedicines(data);
          setError('');
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadMedicines();

    return () => {
      active = false;
    };
  }, [search]);

  return { medicines, setMedicines, loading, error };
}
