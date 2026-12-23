import { Bar } from 'react-chartjs-2';
import { ChartOptions } from 'chart.js';
import { AggregatedMetrics } from '../types/kb';
import { formatNumber, formatPercent } from '../lib/analytics';

interface MetodeKbViewProps {
  metrics: AggregatedMetrics;
}

export function MetodeKbView({ metrics }: MetodeKbViewProps) {
  const labels = ['Kondom', 'PIL', 'Suntik', 'AKDR', 'Implan', 'MOW', 'MOP', 'MAL'];

  const comparisonData = {
    labels,
    datasets: [
      {
        label: 'KB Modern (Q–W, X)',
        data: [
          metrics.modernDetail.kondom,
          metrics.modernDetail.pil,
          metrics.modernDetail.suntik,
          metrics.modernDetail.akdr,
          metrics.modernDetail.implan,
          metrics.modernDetail.mow,
          metrics.modernDetail.mop,
          metrics.mal,
        ],
        backgroundColor: '#2563EB',
        borderRadius: 6,
      },
      {
        label: 'KBPP (AD–AK)',
        data: [
          metrics.kbppDetail.kondom,
          metrics.kbppDetail.pil,
          metrics.kbppDetail.suntik,
          metrics.kbppDetail.akdr,
          metrics.kbppDetail.implan,
          metrics.kbppDetail.mow,
          metrics.kbppDetail.mop,
          metrics.kbppDetail.mal,
        ],
        backgroundColor: '#10B981',
        borderRadius: 6,
      },
      {
        label: 'KBPK (AM–AT)',
        data: [
          metrics.kbpkDetail.kondom,
          metrics.kbpkDetail.pil,
          metrics.kbpkDetail.suntik,
          metrics.kbpkDetail.akdr,
          metrics.kbpkDetail.implan,
          metrics.kbpkDetail.mow,
          metrics.kbpkDetail.mop,
          metrics.kbpkDetail.mal,
        ],
        backgroundColor: '#F59E0B',
        borderRadius: 6,
      },
    ],
  };

  const chartOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { usePointStyle: true, boxWidth: 8, color: '#475569' },
      },
      tooltip: { backgroundColor: '#0F172A', padding: 10, cornerRadius: 8 },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#475569' } },
      y: { beginAtZero: true, grid: { color: '#F1F5F9' }, ticks: { color: '#64748B' } },
    },
  };

  const mkjpParts = [
    { label: 'Implan (AX)', val: metrics.mkjpImplan, bar: 'bg-[#2563EB]' },
    { label: 'IUD / AKDR (AY)', val: metrics.mkjpIud, bar: 'bg-emerald-500' },
    { label: 'MOW (AZ)', val: metrics.mkjpMow, bar: 'bg-amber-500' },
    { label: 'MOP (BA)', val: metrics.mkjpMop, bar: 'bg-slate-500' },
  ];

  const safetyItems = [
    { label: 'MAL (Kolom X)', value: metrics.mal },
    { label: 'Komplikasi KB (Kolom Y)', value: metrics.komplikasiKB },
    { label: 'Kegagalan KB (Kolom Z)', value: metrics.kegagalanKB },
    { label: 'Efek Samping KB (Kolom AA)', value: metrics.efekSampingKB },
    { label: 'Drop Out KB (Kolom AB)', value: metrics.dropOutKB },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="nexus-card p-6">
          <div className="text-xs font-medium text-slate-500">Total KB Pasca Persalinan (AC)</div>
          <div className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatNumber(metrics.kbppTotal)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {formatPercent(metrics.persenKBPPTerhadapKBBaru)} dari KB Baru
          </div>
        </div>
        <div className="nexus-card p-6">
          <div className="text-xs font-medium text-slate-500">Total KB Pasca Keguguran (AL)</div>
          <div className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatNumber(metrics.kbpkTotal)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">Rincian metode kolom AM–AT</div>
        </div>
        <div className="nexus-card p-6">
          <div className="text-xs font-medium text-slate-500">Total Peserta MKJP (AW)</div>
          <div className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatNumber(metrics.totalMKJP)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {formatPercent(metrics.persenMKJPTerhadapKBBaru)} terhadap KB Baru
          </div>
        </div>
      </div>

      {/* Grouped Bar Chart */}
      <div className="nexus-card p-6">
        <h2 className="text-base font-bold text-slate-900">
          Perbandingan Metode Modern, KBPP &amp; KBPK
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-5">
          Distribusi setiap jenis alat kontrasepsi pada layanan rutin, pasca persalinan, dan pasca keguguran
        </p>
        <div className="h-80 relative">
          <Bar data={comparisonData} options={chartOptions} />
        </div>
      </div>

      {/* Bottom 2 Columns */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="nexus-card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">Komposisi MKJP (Kolom AX–BA)</h2>
          <div className="space-y-4">
            {mkjpParts.map((part) => {
              const share =
                metrics.totalMKJP > 0 ? Number(((part.val / metrics.totalMKJP) * 100).toFixed(1)) : 0;
              return (
                <div key={part.label}>
                  <div className="flex justify-between text-xs font-medium mb-1.5">
                    <span className="text-slate-700">{part.label}</span>
                    <span className="tabular-nums font-semibold text-slate-900">
                      {formatNumber(part.val)} · {formatPercent(share)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full ${part.bar}`} style={{ width: `${share}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="nexus-card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Keamanan, Efek Samping &amp; Putus Pakai (Kolom X–AB)
          </h2>
          <dl className="divide-y divide-slate-100">
            {safetyItems.map((item) => (
              <div key={item.label} className="py-3 flex items-center justify-between text-sm">
                <dt className="text-slate-600">{item.label}</dt>
                <dd className="font-bold text-slate-900 tabular-nums">{formatNumber(item.value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
