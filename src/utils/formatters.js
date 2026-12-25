export function getTodayISO() {
  const now = new Date();
  const tzOffsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - tzOffsetMs).toISOString().slice(0, 10);
}

export function fmtRp(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? num : 0);
}

export function fmtRpCompact(value) {
  const num = Math.abs(Number(value || 0));
  const sign = Number(value || 0) < 0 ? '-' : '';
  if (num >= 1_000_000_000) return `${sign}Rp ${(num / 1_000_000_000).toFixed(num % 1_000_000_000 === 0 ? 0 : 1)}M`;
  if (num >= 1_000_000) return `${sign}Rp ${(num / 1_000_000).toFixed(num % 1_000_000 === 0 ? 0 : 1)}jt`;
  if (num >= 1_000) return `${sign}Rp ${Math.round(num / 1_000)}rb`;
  return `${sign}Rp ${Math.round(num)}`;
}

export function fmtDateShort(iso) {
  if (!iso) return '-';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function parseIndoNumber(raw, fallback = 0) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : fallback;
  if (raw === null || raw === undefined) return fallback;
  let str = String(raw).trim();
  if (!str) return fallback;
  str = str.replace(/rp\.?/gi, '').replace(/\s+/g, '');
  const hasComma = str.includes(',');
  const hasDot = str.includes('.');
  if (hasComma && hasDot) {
    if (str.lastIndexOf(',') > str.lastIndexOf('.')) {
      str = str.replace(/\./g, '').replace(',', '.');
    } else {
      str = str.replace(/,/g, '');
    }
  } else if (hasDot) {
    if (/^\d{1,3}(\.\d{3})+$/.test(str)) {
      str = str.replace(/\./g, '');
    }
  } else if (hasComma) {
    if (/^\d{1,3}(,\d{3})+$/.test(str)) {
      str = str.replace(/,/g, '');
    } else {
      str = str.replace(',', '.');
    }
  }
  str = str.replace(/[^0-9.-]/g, '');
  const n = Number(str);
  return Number.isFinite(n) ? n : fallback;
}

export function normalizeDateISO(raw, fallback) {
  const fb = fallback || getTodayISO();
  if (!raw) return fb;
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (m) {
    const day = m[1].padStart(2, '0');
    const mon = m[2].padStart(2, '0');
    let yr = m[3];
    if (yr.length === 2) yr = `20${yr}`;
    if (Number(mon) >= 1 && Number(mon) <= 12 && Number(day) >= 1 && Number(day) <= 31) {
      return `${yr}-${mon}-${day}`;
    }
  }
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    const tzOffsetMs = parsed.getTimezoneOffset() * 60000;
    return new Date(parsed.getTime() - tzOffsetMs).toISOString().slice(0, 10);
  }
  return fb;
}

export function safeFileSlug(name, fallback = 'Proyek_Baru') {
  const cleaned = String(name || fallback)
    .trim()
    .replace(/[<>:"/\\|?*]+/g, '')
    .replace(/\s+/g, '_');
  return cleaned || fallback;
}
