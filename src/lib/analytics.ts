import {
  AggregatedMetrics,
  AlertItem,
  AlertThresholds,
  PuskesmasKBRecord,
} from '../types/kb';

const safePct = (num: number, den: number): number => {
  if (!den || den <= 0) return 0;
  return Number(((num / den) * 100).toFixed(1));
};

export function aggregateRecords(records: PuskesmasKBRecord[]): AggregatedMetrics {
  const acc: AggregatedMetrics = {
    puskesmasCount: records.length,
    estimatedTotalPUS: 0,
    totalKBBaru: 0,
    totalKBModern: 0,
    totalMKJP: 0,
    mkjpImplan: 0,
    mkjpIud: 0,
    mkjpMow: 0,
    mkjpMop: 0,
    skriningKescatin: 0,
    skriningFasyankes: 0,
    skriningTotal: 0,
    tidakInginHamilTotal: 0,
    tidakInginHamilTanpaKB: 0,
    berencanaHamilTotal: 0,
    berencanaRisikoKesehatan: 0,
    berencanaRisikoPakaiKB: 0,
    pusLakiHIVSifilisHepB: 0,
    pus4T: 0,
    pus4TPakaiKB: 0,
    pus4TBelumKB: 0,
    modernDetail: {
      kondom: 0,
      pil: 0,
      suntik: 0,
      akdr: 0,
      implan: 0,
      mow: 0,
      mop: 0,
    },
    mal: 0,
    komplikasiKB: 0,
    kegagalanKB: 0,
    efekSampingKB: 0,
    dropOutKB: 0,
    kbppTotal: 0,
    kbppDetail: {
      kondom: 0,
      pil: 0,
      suntik: 0,
      akdr: 0,
      implan: 0,
      mow: 0,
      mop: 0,
      mal: 0,
    },
    kbpkTotal: 0,
    kbpkDetail: {
      kondom: 0,
      pil: 0,
      suntik: 0,
      akdr: 0,
      implan: 0,
      mow: 0,
      mop: 0,
      mal: 0,
    },
    skriningYaCount: 0,
    kesproCatinYaCount: 0,
    rasioKBBaruTerhadapPUS: 0,
    persenModernTerhadapPUS: 0,
    persenMKJPTerhadapKBBaru: 0,
    persenSkriningTerhadapPUS: 0,
    persenSkriningTerhadapTarget: 0,
    persenKBPPTerhadapKBBaru: 0,
    persenPuskesmasSkriningYa: 0,
    persenPuskesmasKesproYa: 0,
    persenDropOut: 0,
    persenUnmetNeed: 0,
  };

  for (const r of records) {
    acc.skriningKescatin += r.skriningKescatin;
    acc.skriningFasyankes += r.skriningFasyankes;
    acc.skriningTotal += r.skriningTotal;

    acc.tidakInginHamilTotal += r.tidakInginHamilTotal;
    acc.tidakInginHamilTanpaKB += r.tidakInginHamilTanpaKB;

    acc.berencanaHamilTotal += r.berencanaHamilTotal;
    acc.berencanaRisikoKesehatan += r.berencanaRisikoKesehatan;
    acc.berencanaRisikoPakaiKB += r.berencanaRisikoPakaiKB;

    acc.pusLakiHIVSifilisHepB += r.pusLakiHIVSifilisHepB;
    acc.pus4T += r.pus4T;
    acc.pus4TPakaiKB += r.pus4TPakaiKB;

    acc.totalKBBaru += r.kbBaru;
    acc.totalKBModern += r.kbModern;

    acc.modernDetail.kondom += r.modernDetail.kondom;
    acc.modernDetail.pil += r.modernDetail.pil;
    acc.modernDetail.suntik += r.modernDetail.suntik;
    acc.modernDetail.akdr += r.modernDetail.akdr;
    acc.modernDetail.implan += r.modernDetail.implan;
    acc.modernDetail.mow += r.modernDetail.mow;
    acc.modernDetail.mop += r.modernDetail.mop;

    acc.mal += r.mal;
    acc.komplikasiKB += r.komplikasiKB;
    acc.kegagalanKB += r.kegagalanKB;
    acc.efekSampingKB += r.efekSampingKB;
    acc.dropOutKB += r.dropOutKB;

    acc.kbppTotal += r.kbppTotal;
    acc.kbppDetail.kondom += r.kbppDetail.kondom;
    acc.kbppDetail.pil += r.kbppDetail.pil;
    acc.kbppDetail.suntik += r.kbppDetail.suntik;
    acc.kbppDetail.akdr += r.kbppDetail.akdr;
    acc.kbppDetail.implan += r.kbppDetail.implan;
    acc.kbppDetail.mow += r.kbppDetail.mow;
    acc.kbppDetail.mop += r.kbppDetail.mop;
    acc.kbppDetail.mal += r.kbppDetail.mal ?? 0;

    acc.kbpkTotal += r.kbpkTotal;
    acc.kbpkDetail.kondom += r.kbpkDetail.kondom;
    acc.kbpkDetail.pil += r.kbpkDetail.pil;
    acc.kbpkDetail.suntik += r.kbpkDetail.suntik;
    acc.kbpkDetail.akdr += r.kbpkDetail.akdr;
    acc.kbpkDetail.implan += r.kbpkDetail.implan;
    acc.kbpkDetail.mow += r.kbpkDetail.mow;
    acc.kbpkDetail.mop += r.kbpkDetail.mop;
    acc.kbpkDetail.mal += r.kbpkDetail.mal ?? 0;

    if (r.statusSkriningLayakHamil.toLowerCase() === 'ya') acc.skriningYaCount += 1;
    if (r.statusKesproCatin.toLowerCase() === 'ya') acc.kesproCatinYaCount += 1;

    acc.totalMKJP += r.mkjpTotal;
    acc.mkjpImplan += r.mkjpImplan;
    acc.mkjpIud += r.mkjpIud;
    acc.mkjpMow += r.mkjpMow;
    acc.mkjpMop += r.mkjpMop;
  }

  // Fallback total MKJP if AW is empty but breakdown exists
  const mkjpSum = acc.mkjpImplan + acc.mkjpIud + acc.mkjpMow + acc.mkjpMop;
  if (acc.totalMKJP === 0 && mkjpSum > 0) {
    acc.totalMKJP = mkjpSum;
  }

  acc.pus4TBelumKB = Math.max(0, acc.pus4T - acc.pus4TPakaiKB);

  // Best denominator for PUS based on reported Sheet "KB" columns (F + G + I, fallback to modern)
  const pusPool = acc.skriningTotal + acc.tidakInginHamilTotal + acc.berencanaHamilTotal;
  acc.estimatedTotalPUS = pusPool > 0 ? pusPool : acc.totalKBModern;

  acc.rasioKBBaruTerhadapPUS = safePct(acc.totalKBBaru, acc.estimatedTotalPUS);
  acc.persenModernTerhadapPUS = safePct(acc.totalKBModern, acc.estimatedTotalPUS);
  acc.persenMKJPTerhadapKBBaru = safePct(acc.totalMKJP, acc.totalKBBaru);
  acc.persenSkriningTerhadapPUS = safePct(acc.skriningTotal, acc.estimatedTotalPUS);
  acc.persenSkriningTerhadapTarget =
    acc.skriningKescatin + acc.skriningFasyankes > 0
      ? safePct(acc.skriningTotal, acc.skriningKescatin + acc.skriningFasyankes)
      : safePct(acc.skriningTotal, acc.estimatedTotalPUS);
  acc.persenKBPPTerhadapKBBaru = safePct(acc.kbppTotal, acc.totalKBBaru);
  acc.persenPuskesmasSkriningYa = safePct(acc.skriningYaCount, acc.puskesmasCount);
  acc.persenPuskesmasKesproYa = safePct(acc.kesproCatinYaCount, acc.puskesmasCount);
  acc.persenDropOut = safePct(acc.dropOutKB, acc.totalKBModern || acc.totalKBBaru);
  acc.persenUnmetNeed = safePct(acc.tidakInginHamilTanpaKB, acc.tidakInginHamilTotal);

  return acc;
}

export function generateOperationalAlerts(
  records: PuskesmasKBRecord[],
  metrics: AggregatedMetrics,
  thresholds: AlertThresholds
): AlertItem[] {
  const alerts: AlertItem[] = [];

  if (records.length === 0) return alerts;

  // 1. PUS 4T belum pakai KB (M - N)
  const pus4TList = records
    .filter((r) => r.pus4T - r.pus4TPakaiKB > 0)
    .sort((a, b) => b.pus4T - b.pus4TPakaiKB - (a.pus4T - a.pus4TPakaiKB));
  if (metrics.pus4TBelumKB > 0) {
    const isCritical = metrics.pus4TBelumKB >= thresholds.pus4TUnservedWarning * 2;
    alerts.push({
      id: 'pus4t-gap',
      severity: isCritical
        ? 'critical'
        : metrics.pus4TBelumKB >= thresholds.pus4TUnservedWarning
          ? 'warning'
          : 'info',
      severityLabel: isCritical
        ? 'Kritis'
        : metrics.pus4TBelumKB >= thresholds.pus4TUnservedWarning
          ? 'Perlu Perhatian'
          : 'Pantau',
      title: 'PUS 4T Belum Menggunakan KB',
      description: `Selisih antara jumlah PUS 4T (${formatNumber(metrics.pus4T)}) dan PUS 4T pakai KB (${formatNumber(metrics.pus4TPakaiKB)}) memerlukan tindak lanjut konseling prioritas.`,
      valueLabel: `${formatNumber(metrics.pus4TBelumKB)} PUS`,
      metricCount: metrics.pus4TBelumKB,
      affectedPuskesmas: pus4TList.slice(0, 4).map((r) => `${r.namaPuskesmas} (${formatNumber(r.pus4T - r.pus4TPakaiKB)})`),
    });
  }

  // 2. PUS Tidak Ingin Hamil tapi Tidak Pakai KB (H)
  const unmetList = records
    .filter((r) => r.tidakInginHamilTanpaKB > 0)
    .sort((a, b) => b.tidakInginHamilTanpaKB - a.tidakInginHamilTanpaKB);
  if (metrics.tidakInginHamilTanpaKB > 0) {
    const isCritical = metrics.tidakInginHamilTanpaKB >= thresholds.unmetNeedWarning * 2;
    alerts.push({
      id: 'unmet-need',
      severity: isCritical
        ? 'critical'
        : metrics.tidakInginHamilTanpaKB >= thresholds.unmetNeedWarning
          ? 'warning'
          : 'info',
      severityLabel: isCritical
        ? 'Kritis'
        : metrics.tidakInginHamilTanpaKB >= thresholds.unmetNeedWarning
          ? 'Perlu Perhatian'
          : 'Pantau',
      title: 'PUS Tidak Ingin Hamil Tanpa KB',
      description: `${formatNumber(metrics.tidakInginHamilTanpaKB)} PUS (${metrics.persenUnmetNeed}% dari ${formatNumber(metrics.tidakInginHamilTotal)} PUS tidak ingin hamil) tercatat belum memakai kontrasepsi.`,
      valueLabel: `${formatNumber(metrics.tidakInginHamilTanpaKB)} PUS`,
      metricCount: metrics.tidakInginHamilTanpaKB,
      affectedPuskesmas: unmetList.slice(0, 4).map((r) => `${r.namaPuskesmas} (${formatNumber(r.tidakInginHamilTanpaKB)})`),
    });
  }

  // 3. Drop Out KB (AB)
  const dropOutList = records
    .filter((r) => r.dropOutKB > 0)
    .sort((a, b) => b.dropOutKB - a.dropOutKB);
  if (metrics.dropOutKB > 0) {
    const highRate = metrics.persenDropOut >= thresholds.dropOutRateWarning;
    alerts.push({
      id: 'drop-out',
      severity: metrics.persenDropOut >= thresholds.dropOutRateWarning * 2 ? 'critical' : highRate ? 'warning' : 'info',
      severityLabel:
        metrics.persenDropOut >= thresholds.dropOutRateWarning * 2
          ? 'Kritis'
          : highRate
            ? 'Perlu Perhatian'
            : 'Pantau',
      title: 'Angka Drop Out KB Tercatat',
      description: `Rasio putus pakai (Drop Out) mencapai ${metrics.persenDropOut}% terhadap peserta aktif modern. Evaluasi ketersediaan stok dan konseling lanjutan.`,
      valueLabel: `${formatNumber(metrics.dropOutKB)} kasus`,
      metricCount: metrics.dropOutKB,
      affectedPuskesmas: dropOutList.slice(0, 4).map((r) => `${r.namaPuskesmas} (${formatNumber(r.dropOutKB)})`),
    });
  }

  // 4. Efek Samping / Komplikasi / Kegagalan (Y, Z, AA)
  const clinicalIssues = metrics.efekSampingKB + metrics.komplikasiKB + metrics.kegagalanKB;
  const clinicalList = records
    .filter((r) => r.efekSampingKB + r.komplikasiKB + r.kegagalanKB > 0)
    .sort(
      (a, b) =>
        b.efekSampingKB + b.komplikasiKB + b.kegagalanKB -
        (a.efekSampingKB + a.komplikasiKB + a.kegagalanKB)
    );
  if (clinicalIssues > 0) {
    const high = clinicalIssues >= thresholds.sideEffectsWarning;
    alerts.push({
      id: 'clinical-issues',
      severity: metrics.komplikasiKB > 0 || metrics.kegagalanKB > 0 ? 'warning' : high ? 'warning' : 'info',
      severityLabel: high ? 'Perlu Perhatian' : 'Pantau',
      title: 'Efek Samping, Komplikasi & Kegagalan',
      description: `Tercatat ${formatNumber(metrics.efekSampingKB)} efek samping, ${formatNumber(metrics.komplikasiKB)} komplikasi, dan ${formatNumber(metrics.kegagalanKB)} kegagalan KB.`,
      valueLabel: `${formatNumber(clinicalIssues)} kejadian`,
      metricCount: clinicalIssues,
      affectedPuskesmas: clinicalList
        .slice(0, 4)
        .map(
          (r) =>
            `${r.namaPuskesmas} (${formatNumber(r.efekSampingKB + r.komplikasiKB + r.kegagalanKB)})`
        ),
    });
  }

  // 5. Puskesmas belum melaksanakan skrining layak hamil (AU != Ya)
  const notScreeningList = records.filter(
    (r) => r.statusSkriningLayakHamil.toLowerCase() !== 'ya'
  );
  if (notScreeningList.length > 0 && records.length > 1) {
    alerts.push({
      id: 'skrining-status',
      severity: 'info',
      severityLabel: 'Pantau',
      title: 'Skrining Layak Hamil Belum Optimal',
      description: `${notScreeningList.length} dari ${records.length} Puskesmas belum berstatus "Ya" pada kolom pelaksanaan skrining layak hamil (Kolom AU).`,
      valueLabel: `${notScreeningList.length} Puskesmas`,
      metricCount: notScreeningList.length,
      affectedPuskesmas: notScreeningList.slice(0, 4).map((r) => r.namaPuskesmas),
    });
  }

  return alerts;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('id-ID').format(Math.round(value));
}

export function formatPercent(value: number): string {
  return `${value.toLocaleString('id-ID', {
    minimumFractionDigits: value % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 1,
  })}%`;
}

export function exportRecordsToCSV(records: PuskesmasKBRecord[], filename: string) {
  const headers = [
    'No',
    'Kode Puskesmas',
    'Nama Puskesmas',
    'Skrining Kescatin (D)',
    'Skrining Fasyankes (E)',
    'Total Skrining (F)',
    'PUS Tidak Ingin Hamil (G)',
    'Tidak Ingin Hamil Tanpa KB (H)',
    'PUS Berencana Hamil (I)',
    'Risiko Kesehatan (J)',
    'Risiko Pakai KB (K)',
    'PUS Laki HIV/Sifilis/HepB (L)',
    'PUS 4T (M)',
    'PUS 4T Pakai KB (N)',
    'Peserta KB Baru (O)',
    'KB Modern / mCPR (P)',
    'Kondom (Q)',
    'PIL (R)',
    'Suntik (S)',
    'AKDR (T)',
    'Implan (U)',
    'MOW (V)',
    'MOP (W)',
    'MAL (X)',
    'Komplikasi KB (Y)',
    'Kegagalan KB (Z)',
    'Efek Samping KB (AA)',
    'Drop Out KB (AB)',
    'KBPP Total (AC)',
    'KBPK Total (AL)',
    'Skrining Layak Hamil (AU)',
    'Kespro Catin (AV)',
    'MKJP Total (AW)',
    'MKJP Implan (AX)',
    'MKJP IUD (AY)',
    'MKJP MOW (AZ)',
    'MKJP MOP (BA)',
  ];

  const escapeCell = (v: string | number) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const rows = records.map((r) => [
    r.no,
    r.kodePuskesmas,
    r.namaPuskesmas,
    r.skriningKescatin,
    r.skriningFasyankes,
    r.skriningTotal,
    r.tidakInginHamilTotal,
    r.tidakInginHamilTanpaKB,
    r.berencanaHamilTotal,
    r.berencanaRisikoKesehatan,
    r.berencanaRisikoPakaiKB,
    r.pusLakiHIVSifilisHepB,
    r.pus4T,
    r.pus4TPakaiKB,
    r.kbBaru,
    r.kbModern,
    r.modernDetail.kondom,
    r.modernDetail.pil,
    r.modernDetail.suntik,
    r.modernDetail.akdr,
    r.modernDetail.implan,
    r.modernDetail.mow,
    r.modernDetail.mop,
    r.mal,
    r.komplikasiKB,
    r.kegagalanKB,
    r.efekSampingKB,
    r.dropOutKB,
    r.kbppTotal,
    r.kbpkTotal,
    r.statusSkriningLayakHamil,
    r.statusKesproCatin,
    r.mkjpTotal,
    r.mkjpImplan,
    r.mkjpIud,
    r.mkjpMow,
    r.mkjpMop,
  ]);

  const csvContent =
    '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
