// A medicine with this many units or fewer counts as "low stock".
// TEMPORARY: will come from the settings table (Person 3).
export const LOW_STOCK_THRESHOLD = 5;

// 'out' (0), 'low' (1..threshold) or 'ok'
export function stockLevel(quantity) {
  if (quantity <= 0) return 'out';
  if (quantity <= LOW_STOCK_THRESHOLD) return 'low';
  return 'ok';
}
