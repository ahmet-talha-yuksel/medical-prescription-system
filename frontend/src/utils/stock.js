/*
 * stock.js
 *
 * Admin tarafından belirlenen stok eşiğine göre
 * ilaçların stok durumunu hesaplar.
 */

// Varsayılan değer, eski bileşenlerle uyumluluk için korunur.
export const LOW_STOCK_THRESHOLD = 10;

// 'out': stok yok, 'low': düşük stok, 'ok': yeterli stok.
export function stockLevel(quantity, threshold = LOW_STOCK_THRESHOLD) {

  if (quantity <= 0) return 'out';

  if (quantity <= threshold) return 'low';

  return 'ok';
}