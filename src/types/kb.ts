export interface MethodBreakdown {
  kondom: number;
  pil: number;
  suntik: number;
  akdr: number;
  implan: number;
  mow: number;
  mop: number;
  mal?: number;
}

export interface PuskesmasKBRecord {
  rowNumber: number;
  // Kolom A - C
  no: string;
  kodePuskesmas: string;
  namaPuskesmas: string;

  // Kolom D - F: PUS Skrining Layak Hamil
  skriningKescatin: number; // D
  skriningFasyankes: number; // E
  skriningTotal: number; // F

  // Kolom G - H: PUS Tidak Ingin Hamil
  tidakInginHamilTotal: number; // G
  tidakInginHamilTanpaKB: number; // H

  // Kolom I - K: PUS Berencana Hamil
  berencanaHamilTotal: number; // I
  berencanaRisikoKesehatan: number; // J
  berencanaRisikoPakaiKB: number; // K

  // Kolom L - N
  pusLakiHIVSifilisHepB: number; // L
  pus4T: number; // M
  pus4TPakaiKB: number; // N

  // Kolom O - P
  kbBaru: number; // O
  kbModern: number; // P (mCPR)

  // Kolom Q - W: Rincian Metode KB Modern
  modernDetail: {
    kondom: number; // Q
    pil: number; // R
    suntik: number; // S
    akdr: number; // T
    implan: number; // U
    mow: number; // V
    mop: number; // W
  };

  // Kolom X - AB
  mal: number; // X
  komplikasiKB: number; // Y
  kegagalanKB: number; // Z
  efekSampingKB: number; // AA
  dropOutKB: number; // AB

  // Kolom AC - AK: KB Pasca Persalinan (KBPP)
  kbppTotal: number; // AC
  kbppDetail: MethodBreakdown; // AD - AK

  // Kolom AL - AT: KB Pasca Keguguran (KBPK)
  kbpkTotal: number; // AL
  kbpkDetail: MethodBreakdown; // AM - AT

  // Kolom AU - AV: Status Pelaksanaan Puskesmas
  statusSkriningLayakHamil: 'Ya' | 'Tidak' | string; // AU
  statusKesproCatin: 'Ya' | 'Tidak' | string; // AV

  // Kolom AW - BA: MKJP
  mkjpTotal: number; // AW
  mkjpImplan: number; // AX
  mkjpIud: number; // AY
  mkjpMow: number; // AZ
  mkjpMop: number; // BA
}

export interface AggregatedMetrics {
  puskesmasCount: number;
  estimatedTotalPUS: number;

  // Main KPIs
  totalKBBaru: number;
  totalKBModern: number;
  totalMKJP: number;
  mkjpImplan: number;
  mkjpIud: number;
  mkjpMow: number;
  mkjpMop: number;

  // PUS Breakdown
  skriningKescatin: number;
  skriningFasyankes: number;
  skriningTotal: number;
  tidakInginHamilTotal: number;
  tidakInginHamilTanpaKB: number;
  berencanaHamilTotal: number;
  berencanaRisikoKesehatan: number;
  berencanaRisikoPakaiKB: number;
  pusLakiHIVSifilisHepB: number;
  pus4T: number;
  pus4TPakaiKB: number;
  pus4TBelumKB: number;

  // Modern breakdown (Q-W)
  modernDetail: {
    kondom: number;
    pil: number;
    suntik: number;
    akdr: number;
    implan: number;
    mow: number;
    mop: number;
  };

  // Quality & Retention (X-AB)
  mal: number;
  komplikasiKB: number;
  kegagalanKB: number;
  efekSampingKB: number;
  dropOutKB: number;

  // KBPP & KBPK
  kbppTotal: number;
  kbppDetail: Required<MethodBreakdown>;
  kbpkTotal: number;
  kbpkDetail: Required<MethodBreakdown>;

  // Facility status (AU, AV)
  skriningYaCount: number;
  kesproCatinYaCount: number;

  // Ratios (%)
  rasioKBBaruTerhadapPUS: number;
  persenModernTerhadapPUS: number;
  persenMKJPTerhadapKBBaru: number;
  persenSkriningTerhadapPUS: number;
  persenSkriningTerhadapTarget: number;
  persenKBPPTerhadapKBBaru: number;
  persenPuskesmasSkriningYa: number;
  persenPuskesmasKesproYa: number;
  persenDropOut: number;
  persenUnmetNeed: number;
}

export interface AlertItem {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  severityLabel: 'Kritis' | 'Perlu Perhatian' | 'Pantau';
  title: string;
  description: string;
  valueLabel: string;
  metricCount: number;
  affectedPuskesmas: string[];
}

export interface AlertThresholds {
  dropOutRateWarning: number; // % of KB Modern
  pus4TUnservedWarning: number; // count
  unmetNeedWarning: number; // count
  sideEffectsWarning: number; // count
}

export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  modifiedTime?: string;
  ownerName?: string;
}

export interface SpreadsheetMeta {
  spreadsheetId: string;
  title: string;
  sheetNames: string[];
}

export interface ActiveSheetConfig {
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetName: string;
  lastSyncedAt?: string;
}

export type NavTab =
  | 'dashboard'
  | 'data'
  | 'pus'
  | 'metode'
  | 'laporan'
  | 'pengaturan';

export const DEFAULT_ALERT_THRESHOLDS: AlertThresholds = {
  dropOutRateWarning: 5,
  pus4TUnservedWarning: 10,
  unmetNeedWarning: 20,
  sideEffectsWarning: 15,
};
