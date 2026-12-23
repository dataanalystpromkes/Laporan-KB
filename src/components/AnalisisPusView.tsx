import { Bar } from 'react-chartjs-2';
import { ChartOptions } from 'chart.js';
import { AggregatedMetrics, PuskesmasKBRecord } from '../types/kb';
import { formatNumber, formatPercent } from '../lib/analytics';

interface AnalisisPusViewProps {
  records: PuskesmasKBRecord[];
  metrics: AggregatedMetrics;
}

export function AnalisisPusView({ records, metrics }: AnalisisPusViewProps) {
  const pus4TCoverage =
    metrics.pus4T > 0 ? Number(((metrics.pus4TPakaiKB / metrics.pus4T) * 100).toFixed(1)) : 0;

  const chartData = {
    labels: [
      'Skrining Kescatin (D)',
      'Skrining Fasyankes (E)',
      'Tidak Ingin Hamil (G)',
      'Unmet Need (H)',
      'Berencana Hamil (I)',
      'PUS 4T (M)',
      '4T Pakai KB (N)',
    ],
    datasets: [
      {
        label: 'Jumlah PUS',
        data: [
          metrics.skriningKescatin,
          metrics.skriningFasyankes,
          metrics.tidakInginHamilTotal,
          metrics.tidakInginHamilTanpaKB,
          metrics.berencanaHamilTotal,
          metrics.pus4T,
          metrics.pus4TPakaiKB,
        ],
        backgroundColor: [
          '#2563EB',
          '#0EA5E9',
          '#64748B',
          '#DC2626',
          '#10B981',
          '#F59E0B',
          '#16A34A',
        ],
        borderRadius: 8,
        maxBarThickness: 48,
      },
    ],
  };

  const chartOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor: '#0F172A', padding: 10, cornerRadius: 8 },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#475569', font: { size: 11 } } },
      y: { beginAtZero: true, grid: { color: '#F1F5F9' }, ticks: { color: '#64748B', font: { size: 11 } } },
    },
  };

  return (
    <div className="space-y-6">
      {/* Top Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="nexus-card p-5">
          <div className="text-xs font-medium text-slate-500">Total Skrining Layak Hamil (F)</div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatNumber(metrics.skriningTotal)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Kescatin {formatNumber(metrics.skriningKescatin)} · Fasyankes{' '}
            {formatNumber(metrics.skriningFasyankes)}
          </div>
        </div>

        <div className="nexus-card p-5">
          <div className="text-xs font-medium text-slate-500">Tidak Ingin Hamil Tanpa KB (H)</div>
          <div className="text-2xl font-bold text-rose-700 mt-2 tabular-nums">
            {formatNumber(metrics.tidakInginHamilTanpaKB)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {formatPercent(metrics.persenUnmetNeed)} dari {formatNumber(metrics.tidakInginHamilTotal)} PUS
          </div>
        </div>

        <div className="nexus-card p-5">
          <div className="text-xs font-medium text-slate-500">PUS 4T Pakai KB (N / M)</div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatPercent(pus4TCoverage)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {formatNumber(metrics.pus4TPakaiKB)} / {formatNumber(metrics.pus4T)} · Gap{' '}
            {formatNumber(metrics.pus4TBelumKB)}
          </div>
        </div>

        <div className="nexus-card p-5">
          <div className="text-xs font-medium text-slate-500">PUS Laki HIV/Sifilis/HepB (L)</div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatNumber(metrics.pusLakiHIVSifilisHepB)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Risiko Kesehatan (J): {formatNumber(metrics.berencanaRisikoKesehatan)}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="nexus-card p-6">
        <h2 className="text-base font-bold text-slate-900">Profil Kelompok PUS (Kolom D–N)</h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-5">
          Distribusi skrining layak hamil, unmet need, rencana kehamilan, dan cakupan PUS 4T
        </p>
        <div className="h-72 relative">
          <Bar data={chartData} options={chartOptions} />
        </div>
      </div>

      {/* Priority Ranking Table */}
      <div className="nexus-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            Prioritas Tindak Lanjut PUS 4T &amp; Unmet Need
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Diurutkan berdasarkan jumlah PUS 4T belum pakai KB (M – N) tertinggi
          </p>
        </div>
        <div className="overflow-x-auto nexus-scroll">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Nama Puskesmas</th>
                <th className="px-4 py-3 text-right">Skrining (F)</th>
                <th className="px-4 py-3 text-right">Unmet Need (H)</th>
                <th className="px-4 py-3 text-right">Berencana Risiko (J)</th>
                <th className="px-4 py-3 text-right">PUS 4T (M)</th>
                <th className="px-4 py-3 text-right">4T Pakai KB (N)</th>
                <th className="px-5 py-3 text-right">Belum KB (M–N)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums text-[13px]">
              {[...records]
                .sort((a, b) => b.pus4T - b.pus4TPakaiKB - (a.pus4T - a.pus4TPakaiKB))
                .map((r) => {
                  const gap = Math.max(0, r.pus4T - r.pus4TPakaiKB);
                  return (
                    <tr key={`${r.rowNumber}-${r.kodePuskesmas}`} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-semibold text-slate-900">{r.namaPuskesmas}</td>
                      <td className="px-4 py-3 text-right">{formatNumber(r.skriningTotal)}</td>
                      <td className="px-4 py-3 text-right">{formatNumber(r.tidakInginHamilTanpaKB)}</td>
                      <td className="px-4 py-3 text-right">{formatNumber(r.berencanaRisikoKesehatan)}</td>
                      <td className="px-4 py-3 text-right">{formatNumber(r.pus4T)}</td>
                      <td className="px-4 py-3 text-right">{formatNumber(r.pus4TPakaiKB)}</td>
                      <td
                        className={`px-5 py-3 text-right font-bold ${
                          gap > 0 ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {formatNumber(gap)}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
