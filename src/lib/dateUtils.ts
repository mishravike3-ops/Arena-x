/**
 * Parses tournament date + time strings (supports YYYY-MM-DD and 12h/24h times)
 * into a local Date object, returning null when the format cannot be safely parsed.
 */
export function parseMatchDateTime(dateStr: string, timeStr: string): Date | null {
  if (!dateStr || !timeStr) return null;
  const cleanDate = dateStr.trim();
  const cleanTime = timeStr.trim().toUpperCase().replace(/\bIST\b/g, '').trim();

  let year = 0;
  let month = 0;
  let day = 0;

  const isoMatch = cleanDate.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]) - 1;
    day = Number(isoMatch[3]);
  } else {
    const parsedDate = Date.parse(`${cleanDate} ${cleanTime}`);
    if (Number.isFinite(parsedDate)) {
      return new Date(parsedDate);
    }
    const dmyMatch = cleanDate.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (!dmyMatch) return null;
    day = Number(dmyMatch[1]);
    month = Number(dmyMatch[2]) - 1;
    year = Number(dmyMatch[3]);
  }

  const timeMatch = cleanTime.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/);
  if (!timeMatch) return null;

  let hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  const meridiem = timeMatch[3];

  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  const result = new Date(year, month, day, hours, minutes, 0, 0);
  return Number.isNaN(result.getTime()) ? null : result;
}

/**
 * Returns a short, crisp countdown label like "2d 4h", "3h 15m", "18m", or "Starting now".
 */
export function getMatchCountdown(
  dateStr: string,
  timeStr: string,
  nowMs = Date.now()
): string | null {
  const target = parseMatchDateTime(dateStr, timeStr);
  if (!target) return null;
  const diffMs = target.getTime() - nowMs;
  if (diffMs <= -30 * 60 * 1000) return null;
  if (diffMs <= 60 * 1000) return 'Starting now';

  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
