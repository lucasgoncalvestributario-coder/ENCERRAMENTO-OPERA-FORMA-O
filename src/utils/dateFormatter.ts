/**
 * Formats a date string (YYYY-MM-DD, DD/MM/YYYY, etc.) to the required "DD/MM" format
 * for the Opera Formação template.
 */
export function formatToDisplayDate(dateStr: string): string {
  if (!dateStr) return '25/08';

  // If already in DD/MM format
  if (/^\d{2}\/\d{2}$/.test(dateStr.trim())) {
    return dateStr.trim();
  }

  // Handle YYYY-MM-DD (standard HTML date input)
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    const parts = dateStr.trim().split('-');
    const day = parts[2];
    const month = parts[1];
    return `${day}/${month}`;
  }

  // Handle DD/MM/YYYY or DD-MM-YYYY
  if (/^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(dateStr.trim())) {
    const separator = dateStr.includes('/') ? '/' : '-';
    const parts = dateStr.trim().split(separator);
    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    return `${day}/${month}`;
  }

  // Try parsing with Date object
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      return `${day}/${month}`;
    }
  } catch (e) {
    console.warn('Error parsing date:', e);
  }

  return '25/08';
}

/**
 * Formats today's date into YYYY-MM-DD for standard date input default value
 */
export function getTodayDateInputValue(): string {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Format full date for display in history (e.g. "25/08/2026")
 */
export function formatFullDate(rawDateStr: string): string {
  if (!rawDateStr) return '25/08/2026';
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDateStr)) {
    const [y, m, d] = rawDateStr.split('-');
    return `${d}/${m}/${y}`;
  }
  return rawDateStr;
}
