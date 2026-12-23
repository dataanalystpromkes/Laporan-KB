import { DriveSpreadsheetFile, PuskesmasKBRecord, SpreadsheetMeta } from '../types/kb';

export class UnauthorizedError extends Error {
  constructor(message = 'Sesi Google telah berakhir. Silakan masuk kembali.') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch?.[1]) return urlMatch[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

function parseNumber(raw: unknown): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : 0;
  }
  if (raw === null || raw === undefined) return 0;
  const str = String(raw).trim();
  if (!str || str === '-' || str === '—') return 0;

  // Handle Indonesian/European vs US number formatting safely
  const hasDot = str.includes('.');
  const hasComma = str.includes(',');
  let normalized = str.replace(/\s+/g, '');

  if (hasDot && hasComma) {
    if (normalized.lastIndexOf(',') > normalized.lastIndexOf('.')) {
      // 1.234,56 -> 1234.56
      normalized = normalized.replace(/\./g, '').replace(',', '.');
    } else {
      // 1,234.56 -> 1234.56
      normalized = normalized.replace(/,/g, '');
    }
  } else if (hasComma && !hasDot) {
    // 12,5 -> 12.5 or 1,234 -> 1234
    const parts = normalized.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      normalized = normalized.replace(',', '.');
    } else {
      normalized = normalized.replace(/,/g, '');
    }
  } else if (hasDot && !hasComma) {
    const parts = normalized.split('.');
    // If dot separates groups of 3 digits (e.g. 1.234), treat as thousand separator
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      normalized = normalized.replace(/\./g, '');
    }
  }

  const parsed = Number(normalized.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

function parseYesNo(raw: unknown): string {
  const val = String(raw ?? '').trim();
  if (!val) return '';
  const lower = val.toLowerCase();
  if (lower === 'ya' || lower === 'yes' || lower === 'y' || lower === '1' || lower === 'true') {
    return 'Ya';
  }
  if (lower === 'tidak' || lower === 'no' || lower === 't' || lower === '0' || lower === 'false') {
    return 'Tidak';
  }
  return val;
}

async function handleApiResponse(res: Response, contextLabel: string) {
  if (res.status === 401) {
    throw new UnauthorizedError();
  }
  if (!res.ok) {
    let detail = '';
    try {
      const errBody = await res.json();
      detail = errBody?.error?.message || '';
    } catch {
      // ignore json parse error
    }
    throw new Error(
      detail
        ? `${contextLabel}: ${detail}`
        : `${contextLabel} (HTTP ${res.status})`
    );
  }
  return res.json();
}

export async function listUserSpreadsheets(
  accessToken: string,
  searchQuery = ''
): Promise<DriveSpreadsheetFile[]> {
  const safeQuery = searchQuery.trim().replace(/'/g, "\\'");
  const baseFilter =
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false";
  const q = safeQuery ? `${baseFilter} and name contains '${safeQuery}'` : baseFilter;

  const params = new URLSearchParams({
    q,
    fields: 'files(id,name,modifiedTime,owners(displayName))',
    pageSize: '50',
    orderBy: 'modifiedTime desc',
    includeItemsFromAllDrives: 'true',
    supportsAllDrives: 'true',
  });

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await handleApiResponse(res, 'Gagal memuat daftar Google Sheets dari Drive');
  const files: DriveSpreadsheetFile[] = (data.files || []).map(
    (f: { id: string; name: string; modifiedTime?: string; owners?: Array<{ displayName?: string }> }) => ({
      id: f.id,
      name: f.name,
      modifiedTime: f.modifiedTime,
      ownerName: f.owners?.[0]?.displayName,
    })
  );

  // Prioritize files containing "LAPORAN KB" or "KB"
  return files.sort((a, b) => {
    const score = (name: string) => {
      const up = name.toUpperCase();
      if (up.includes('LAPORAN KB')) return 3;
      if (up.includes('KB')) return 2;
      if (up.includes('PUSKESMAS')) return 1;
      return 0;
    };
    const diff = score(b.name) - score(a.name);
    if (diff !== 0) return diff;
    return (b.modifiedTime || '').localeCompare(a.modifiedTime || '');
  });
}

export async function fetchSpreadsheetMeta(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMeta> {
  const params = new URLSearchParams({
    fields: 'properties.title,sheets.properties(title,index)',
  });

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  const data = await handleApiResponse(res, 'Gagal membaca metadata spreadsheet');
  const sheetNames: string[] = (data.sheets || [])
    .map((s: { properties?: { title?: string } }) => s.properties?.title)
    .filter((t: string | undefined): t is string => Boolean(t));

  return {
    spreadsheetId,
    title: data.properties?.title || 'Spreadsheet Tanpa Judul',
    sheetNames,
  };
}

export function pickPreferredSheetName(sheetNames: string[]): string {
  const exact = sheetNames.find((s) => s.trim().toUpperCase() === 'KB');
  if (exact) return exact;
  const includes = sheetNames.find((s) => s.trim().toUpperCase().includes('KB'));
  if (includes) return includes;
  return sheetNames[0] || 'KB';
}

export async function fetchKBSheetRows(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string
): Promise<PuskesmasKBRecord[]> {
  const escapedSheet = sheetName.replace(/'/g, "''");
  const range = `'${escapedSheet}'!A3:BA1000`;
  const params = new URLSearchParams({
    valueRenderOption: 'UNFORMATTED_VALUE',
    dateTimeRenderOption: 'FORMATTED_STRING',
  });

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  const data = await handleApiResponse(res, `Gagal membaca data dari sheet "${sheetName}"`);
  const rows: unknown[][] = data.values || [];

  const records: PuskesmasKBRecord[] = [];
  rows.forEach((row, idx) => {
    const get = (colIdx: number) => (colIdx < row.length ? row[colIdx] : '');
    const namaPuskesmas = String(get(2) ?? '').trim();
    const kodePuskesmas = String(get(1) ?? '').trim();
    const noRaw = String(get(0) ?? '').trim();

    // Skip empty rows and summary/total rows commonly placed at the bottom of Excel reports
    if (!namaPuskesmas) return;
    const upperName = namaPuskesmas.toUpperCase();
    const upperNo = noRaw.toUpperCase();
    if (
      upperName === 'JUMLAH' ||
      upperName === 'TOTAL' ||
      upperName.startsWith('TOTAL ') ||
      upperName.startsWith('JUMLAH ') ||
      upperNo === 'TOTAL' ||
      upperNo === 'JUMLAH'
    ) {
      return;
    }

    records.push({
      rowNumber: idx + 3,
      no: noRaw || String(records.length + 1),
      kodePuskesmas,
      namaPuskesmas,

      skriningKescatin: parseNumber(get(3)), // D
      skriningFasyankes: parseNumber(get(4)), // E
      skriningTotal: parseNumber(get(5)), // F

      tidakInginHamilTotal: parseNumber(get(6)), // G
      tidakInginHamilTanpaKB: parseNumber(get(7)), // H

      berencanaHamilTotal: parseNumber(get(8)), // I
      berencanaRisikoKesehatan: parseNumber(get(9)), // J
      berencanaRisikoPakaiKB: parseNumber(get(10)), // K

      pusLakiHIVSifilisHepB: parseNumber(get(11)), // L
      pus4T: parseNumber(get(12)), // M
      pus4TPakaiKB: parseNumber(get(13)), // N

      kbBaru: parseNumber(get(14)), // O
      kbModern: parseNumber(get(15)), // P

      modernDetail: {
        kondom: parseNumber(get(16)), // Q
        pil: parseNumber(get(17)), // R
        suntik: parseNumber(get(18)), // S
        akdr: parseNumber(get(19)), // T
        implan: parseNumber(get(20)), // U
        mow: parseNumber(get(21)), // V
        mop: parseNumber(get(22)), // W
      },

      mal: parseNumber(get(23)), // X
      komplikasiKB: parseNumber(get(24)), // Y
      kegagalanKB: parseNumber(get(25)), // Z
      efekSampingKB: parseNumber(get(26)), // AA
      dropOutKB: parseNumber(get(27)), // AB

      kbppTotal: parseNumber(get(28)), // AC
      kbppDetail: {
        kondom: parseNumber(get(29)), // AD
        pil: parseNumber(get(30)), // AE
        suntik: parseNumber(get(31)), // AF
        akdr: parseNumber(get(32)), // AG
        implan: parseNumber(get(33)), // AH
        mow: parseNumber(get(34)), // AI
        mop: parseNumber(get(35)), // AJ
        mal: parseNumber(get(36)), // AK
      },

      kbpkTotal: parseNumber(get(37)), // AL
      kbpkDetail: {
        kondom: parseNumber(get(38)), // AM
        pil: parseNumber(get(39)), // AN
        suntik: parseNumber(get(40)), // AO
        akdr: parseNumber(get(41)), // AP
        implan: parseNumber(get(42)), // AQ
        mow: parseNumber(get(43)), // AR
        mop: parseNumber(get(44)), // AS
        mal: parseNumber(get(45)), // AT
      },

      statusSkriningLayakHamil: parseYesNo(get(46)), // AU
      statusKesproCatin: parseYesNo(get(47)), // AV

      mkjpTotal: parseNumber(get(48)), // AW
      mkjpImplan: parseNumber(get(49)), // AX
      mkjpIud: parseNumber(get(50)), // AY
      mkjpMow: parseNumber(get(51)), // AZ
      mkjpMop: parseNumber(get(52)), // BA
    });
  });

  return records;
}
