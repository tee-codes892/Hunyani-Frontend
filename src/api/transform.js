/** Recursively map object keys from snake_case to camelCase (Laravel JSON → app state). */
function toCamel(key) {
  return key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

export function keysToCamel(value) {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(keysToCamel);
  if (typeof value !== 'object') return value;
  if (value instanceof Date) return value;
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [
      toCamel(k),
      v !== null && typeof v === 'object' && !Array.isArray(v) ? keysToCamel(v) : Array.isArray(v) ? v.map(keysToCamel) : v,
    ])
  );
}

function toSnake(key) {
  return key.replace(/([A-Z])/g, '_$1').toLowerCase().replace(/^_/, '');
}

/** One-level snake_case for Laravel request bodies from camelCase app state */
export function keysToSnake(obj) {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(keysToSnake);
  if (typeof obj !== 'object') return obj;
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => {
      const val =
        v !== null && typeof v === 'object' && !Array.isArray(v)
          ? keysToSnake(v)
          : Array.isArray(v)
            ? v.map((item) => (item && typeof item === 'object' ? keysToSnake(item) : item))
            : v;
      return [toSnake(k), val];
    })
  );
}
