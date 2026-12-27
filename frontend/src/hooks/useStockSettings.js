/*
 * useStockSettings.js
 *
 * Admin tarafından belirlenen düşük stok eşiğini
 * backend üzerinden getirir.
 */

import { useEffect, useState } from 'react';
import medicineService from '../services/medicineService.js';

export default function useStockSettings() {

  const [threshold, setThreshold] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {

    let active = true;

    async function loadSettings() {

      try {

        const settings = await medicineService.getSettings();

        if (active) {
          setThreshold(settings.low_stock_threshold);
        }

      } catch (err) {

        if (active) setError(err.message);

      } finally {

        if (active) setLoading(false);
      }
    }

    loadSettings();

    return () => {
      active = false;
    };

  }, []);

  return { threshold, loading, error };
}