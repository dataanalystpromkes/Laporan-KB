import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Tooltip,
  Legend,
  ChartOptions,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import {
  UserPlus,
  ShieldCheck,
  Activity,
  AlertTriangle,
  AlertCircle,
  Info,
  FileSpreadsheet,
  ArrowUpRight,
} from 'lucide-react';
import {
  ActiveSheetConfig,
  AggregatedMetrics,
  AlertItem,
  PuskesmasKBRecord,
} from '../types/kb';
import { formatNumber, formatPercent } from '../lib/analytics';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Tooltip,
  Legend
);

interface DashboardViewProps {
  records: PuskesmasKBRecord[];
  allRecordsCount: number;
  metrics: AggregatedMetrics;
  alerts: AlertItem[];
  isLoading: boolean;
  error: string | null;
  activeConfig: ActiveSheetConfig | null;
  onOpenConnector: () => void;
  onRetry: () => void;
  onNavigateToData: () => void;
}

export function DashboardView({
  records,
  allRecordsCount,
  metrics,
  alerts,
  isLoading,
  error,
  activeConfig,
  onOpenConnector,
  onRetry,
  onNavigateToData,
}: DashboardViewProps) {
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="nexus-card p-6 h-36 animate-pulse">
              <div className="h-4 w-32 bg-slate-200 rounded mb-4" />
              <div className="h-9 w-24 bg-slate-200 rounded mb-3" />
              <div className="h-3 w-44 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {[1, 2].map((i) => (
            <div key={i} className="nexus-card p-6 h-80 animate-pulse">
              <div className="h-4 w-48 bg-slate-200 rounded mb-2" />
              <div className="h-3 w-64 bg-slate-100 rounded mb-6" />
              <div className="h-52 bg-slate-100 rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="nexus-card p-8 border border-rose-200 bg-rose-50/60">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 mt-0.5 shrink-0" />
          <div className="flex-1">
            <h2 className="text-base font-bold text-rose-900">
              Gagal Membaca Data Google Sheets
            </h2>
            <p className="text-sm text-rose-800 mt-1">{error}</p>
            <div className="flex flex-wrap gap-3 mt-5">
              <button
                type="button"
                onClick={onRetry}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8]"
              >
                Coba Muat Ulang
              </button>
              <button
                type="button"
                onClick={onOpenConnector}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Pilih Spreadsheet Lain
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!activeConfig || allRecordsCount === 0) {
    return (
      <div className="nexus-card p-12 text-center">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center mx-auto mb-4">
          <FileSpreadsheet className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          {activeConfig ? `Belum Ada Baris Data di Sheet "${activeConfig.sheetName}"` : 'Hubungkan Spreadsheet Laporan KB'}
        </h2>
        <p className="text-sm text-slate-500 max-w-md mx-auto mt-2">
          {activeConfig
            ? 'Pastikan baris data Puskesmas dimulai pada baris ke-3 dengan Nama Puskesmas pada Kolom C.'
            : 'Pilih file LAPORAN KB dari Google Drive Anda atau tempel URL spreadsheet untuk menampilkan analitik.'}
        </p>
        <button
          type="button"
          onClick={onOpenConnector}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-xl hover:bg-[#1D4ED8]"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Pilih Google Sheets
        </button>
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="nexus-card p-10 text-center">
        <p className="text-sm font-semibold text-slate-800">
          Tidak ada Puskesmas yang sesuai dengan pencarian atau filter aktif.
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Ubah kata kunci pencarian atau pilih &ldquo;Semua Puskesmas&rdquo; di bagian atas.
        </p>
      </div>
    );
  }

  // Smooth Line Chart (Left): KB Baru (O) vs KBPP (AC)
  const isSingle = records.length === 1;
  const lineLabels = isSingle
    ? ['Skrining (F)', 'KB Baru (O)', 'Modern (P)', 'KBPP (AC)', 'KBPK (AL)', 'MKJP (AW)']
    : records.slice(0, 14).map((r) =>
        r.namaPuskesmas.length > 16 ? `${r.namaPuskesmas.slice(0, 15)}…` : r.namaPuskesmas
      );

  const lineData = {
    labels: lineLabels,
    datasets: isSingle
      ? [
          {
            label: 'Volume Layanan Puskesmas',
            data: [
              records[0].skriningTotal,
              records[0].kbBaru,
              records[0].kbModern,
              records[0].kbppTotal,
              records[0].kbpkTotal,
              records[0].mkjpTotal,
            ],
            borderColor: '#2563EB',
            backgroundColor: 'rgba(37, 99, 235, 0.12)',
            fill: true,
            tension: 0.4,
            pointRadius: 4,
            pointBackgroundColor: '#2563EB',
            borderWidth: 2.5,
          },
          {
            label: 'Pembanding KBPP (AC)',
            data: [
              records[0].skriningKescatin,
              records[0].kbppTotal,
              records[0].mkjpTotal,
              records[0].kbppTotal,
              records[0].kbpkTotal,
              records[0].mkjpImplan,
            ],
            borderColor: '#10B981',
            backgroundColor: 'rgba(16, 185, 129, 0.08)',
            fill: true,
            tension: 0.4,
            pointRadius: 3.5,
            pointBackgroundColor: '#10B981',
            borderWidth: 2,
          },
        ]
      : [
          {
            label: 'Peserta KB Baru (Kolom O)',
            data: records.slice(0, 14).map((r) => r.kbBaru),
            borderColor: '#2563EB',
            backgroundColor: 'rgba(37, 99, 235, 0.10)',
            fill: true,
            tension: 0.42,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointBackgroundColor: '#2563EB',
            borderWidth: 2.5,
          },
          {
            label: 'KB Pasca Persalinan / KBPP (Kolom AC)',
            data: records.slice(0, 14).map((r) => r.kbppTotal),
            borderColor: '#10B981',
            backgroundColor: 'rgba(16, 185, 129, 0.08)',
            fill: true,
            tension: 0.42,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointBackgroundColor: '#10B981',
            borderWidth: 2.5,
          },
        ],
  };

  const lineOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          usePointStyle: true,
          boxWidth: 8,
          font: { family: 'Plus Jakarta Sans, sans-serif', size: 12 },
          color: '#475569',
        },
      },
      tooltip: {
        backgroundColor: '#0F172A',
        padding: 10,
        cornerRadius: 8,
        titleFont: { family: 'Plus Jakarta Sans, sans-serif', size: 12 },
        bodyFont: { family: 'Plus Jakarta Sans, sans-serif', size: 12 },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#64748B', font: { size: 11 }, maxRotation: 30 },
      },
      y: {
        beginAtZero: true,
        grid: { color: '#F1F5F9' },
        ticks: { color: '#64748B', font: { size: 11 } },
      },
    },
  };

  // Horizontal Bar Chart (Right): Distribusi Metode KB Modern (Q - W)
  const methodItems = [
    { label: 'Kondom (Q)', value: metrics.modernDetail.kondom, color: '#64748B' },
    { label: 'PIL (R)', value: metrics.modernDetail.pil, color: '#EAB308' },
    { label: 'Suntik (S)', value: metrics.modernDetail.suntik, color: '#2563EB' },
    { label: 'AKDR / IUD (T)', value: metrics.modernDetail.akdr, color: '#10B981' },
    { label: 'Implan (U)', value: metrics.modernDetail.implan, color: '#0EA5E9' },
    { label: 'MOW (V)', value: metrics.modernDetail.mow, color: '#475569' },
    { label: 'MOP (W)', value: metrics.modernDetail.mop, color: '#94A3B8' },
  ];

  const barData = {
    labels: methodItems.map((m) => m.label),
    datasets: [
      {
        label: 'Jumlah Peserta',
        data: methodItems.map((m) => m.value),
        backgroundColor: methodItems.map((m) => m.color),
        borderRadius: 7,
        barThickness: 22,
      },
    ],
  };

  const barOptions: ChartOptions<'bar'> = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0F172A',
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        grid: { color: '#F1F5F9' },
        ticks: { color: '#64748B', font: { size: 11 } },
      },
      y: {
        grid: { display: false },
        ticks: { color: '#334155', font: { size: 12, weight: 500 } },
      },
    },
  };

  const progressBars = [
    {
      label: 'Cakupan Skrining Layak Hamil (Kolom F / PUS)',
      percent: metrics.persenSkriningTerhadapPUS,
      detail: `${formatNumber(metrics.skriningTotal)} dari ${formatNumber(metrics.estimatedTotalPUS)} estimasi PUS`,
      barClass: 'bg-[#2563EB]',
    },
    {
      label: 'KB Pasca Persalinan terhadap KB Baru (AC / O)',
      percent: metrics.persenKBPPTerhadapKBBaru,
      detail: `${formatNumber(metrics.kbppTotal)} dari ${formatNumber(metrics.totalKBBaru)} peserta KB baru`,
      barClass: 'bg-emerald-500',
    },
    {
      label: 'Proporsi MKJP terhadap KB Baru (AW / O)',
      percent: metrics.persenMKJPTerhadapKBBaru,
      detail: `${formatNumber(metrics.totalMKJP)} dari ${formatNumber(metrics.totalKBBaru)} peserta KB baru`,
      barClass: 'bg-amber-500',
    },
    {
      label: 'Puskesmas Melaksanakan Skrining = Ya (Kolom AU)',
      percent: metrics.persenPuskesmasSkriningYa,
      detail: `${metrics.skriningYaCount} dari ${metrics.puskesmasCount} Puskesmas aktif`,
      barClass: 'bg-sky-500',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Subtle source context strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-slate-700">{activeConfig.spreadsheetTitle}</span>
          <span aria-hidden="true">·</span>
          <span>Sheet &ldquo;{activeConfig.sheetName}&rdquo;</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{metrics.puskesmasCount} Puskesmas ditampilkan</span>
          {activeConfig.lastSyncedAt && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Sinkron {activeConfig.lastSyncedAt}</span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={onNavigateToData}
          className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
        >
          Lihat tabel mentah
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* A. 3 Kartu Metrik Utama (Atas) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Total Peserta KB Baru */}
        <div className="nexus-card p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <span className="text-sm font-medium text-slate-500">Total Peserta KB Baru</span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {formatNumber(metrics.totalKBBaru)}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">Kolom O · Rasio terhadap PUS</span>
              <span className="font-semibold text-emerald-700 tabular-nums">
                {formatPercent(metrics.rasioKBBaruTerhadapPUS)}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Total Pengguna KB Modern / mCPR */}
        <div className="nexus-card p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <span className="text-sm font-medium text-slate-500">KB Modern (mCPR)</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {formatNumber(metrics.totalKBModern)}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">Kolom P · Cakupan thd total PUS</span>
              <span className="font-semibold text-emerald-700 tabular-nums">
                {formatPercent(metrics.persenModernTerhadapPUS)}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Total Peserta KB MKJP */}
        <div className="nexus-card p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <span className="text-sm font-medium text-slate-500">Peserta KB MKJP</span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {formatNumber(metrics.totalMKJP)}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-500">
              <span className="tabular-nums">
                Implan {formatNumber(metrics.mkjpImplan)} · IUD {formatNumber(metrics.mkjpIud)}
              </span>
              <span className="font-semibold text-amber-700 tabular-nums">
                {formatPercent(metrics.persenMKJPTerhadapKBBaru)} dr KB Baru
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* B. Grafik Tengah (2 Kolom) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="nexus-card p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">
              Tren &amp; Perbandingan Layanan KB
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isSingle
                ? `Profil layanan ${records[0].namaPuskesmas}`
                : `Peserta KB Baru (O) vs KB Pasca Persalinan / KBPP (AC)${records.length > 14 ? ' · 14 Puskesmas teratas' : ''}`}
            </p>
          </div>
          <div className="h-[290px] relative">
            <Line data={lineData} options={lineOptions} />
          </div>
        </div>

        <div className="nexus-card p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">
              Distribusi Metode KB Modern
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Rincian penggunaan metode modern (Kolom Q – W)
            </p>
          </div>
          <div className="h-[290px] relative">
            <Bar data={barData} options={barOptions} />
          </div>
        </div>
      </div>

      {/* C. Panel Bawah (2 Kolom) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Operational Alerts */}
        <div className="nexus-card p-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Peringatan Operasional / Insight KB
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Sorotan otomatis PUS 4T, Unmet Need, Drop Out, dan Efek Samping
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500 tabular-nums shrink-0">
              {alerts.length} item
            </span>
          </div>

          {alerts.length === 0 ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 text-sm text-emerald-900">
              Seluruh indikator operasional berada dalam batas aman pada filter Puskesmas saat ini.
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map((alert) => {
                const styleMap = {
                  critical: {
                    box: 'bg-rose-50/80 border-rose-200 text-rose-950',
                    icon: <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />,
                    sev: 'text-rose-700',
                  },
                  warning: {
                    box: 'bg-amber-50/80 border-amber-200 text-amber-950',
                    icon: <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />,
                    sev: 'text-amber-700',
                  },
                  info: {
                    box: 'bg-slate-50 border-slate-200 text-slate-900',
                    icon: <Info className="w-4 h-4 text-slate-600 mt-0.5 shrink-0" />,
                    sev: 'text-slate-600',
                  },
                }[alert.severity];

                return (
                  <div key={alert.id} className={`rounded-xl border p-4 ${styleMap.box}`}>
                    <div className="flex items-start gap-3">
                      {styleMap.icon}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold">{alert.title}</h3>
                          <span className={`text-xs font-semibold tabular-nums ${styleMap.sev}`}>
                            {alert.severityLabel} · {alert.valueLabel}
                          </span>
                        </div>
                        <p className="text-xs opacity-85 mt-1 leading-relaxed">
                          {alert.description}
                        </p>
                        {alert.affectedPuskesmas.length > 0 && (
                          <p className="text-[11px] opacity-75 mt-2">
                            Prioritas: {alert.affectedPuskesmas.join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Capaian Program & Alokasi */}
        <div className="nexus-card p-6">
          <div className="mb-5">
            <h2 className="text-base font-bold text-slate-900">
              Capaian Program &amp; Alokasi
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Rasio cakupan layanan utama berdasarkan agregasi data aktif
            </p>
          </div>

          <div className="space-y-6">
            {progressBars.map((item) => {
              const clamped = Math.min(100, Math.max(0, item.percent));
              return (
                <div key={item.label}>
                  <div className="flex items-baseline justify-between gap-3 mb-2">
                    <span className="text-sm font-medium text-slate-800">{item.label}</span>
                    <span className="text-sm font-bold text-slate-900 tabular-nums shrink-0">
                      {formatPercent(item.percent)}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${item.barClass}`}
                      style={{ width: `${clamped}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5 tabular-nums">{item.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
