import { useMemo, useState } from 'react';
import { Download, ArrowUpDown } from 'lucide-react';
import { PuskesmasKBRecord } from '../types/kb';
import { exportRecordsToCSV, formatNumber } from '../lib/analytics';

interface DataPuskesmasViewProps {
  records: PuskesmasKBRecord[];
  sheetName?: string;
}

type ColumnGroup = 'ringkasan' | 'pus' | 'modern' | 'risiko' | 'mkjp';

const GROUPS: Array<{ id: ColumnGroup; label: string }> = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'pus', label: 'PUS & Skrining (D–N)' },
  { id: 'modern', label: 'Metode Modern (Q–W)' },
  { id: 'risiko', label: 'Risiko & KBPP/KBPK' },
  { id: 'mkjp', label: 'MKJP & Status (AU–BA)' },
];

type SortKey = 'namaPuskesmas' | 'kbBaru' | 'kbModern' | 'mkjpTotal' | 'skriningTotal' | 'dropOutKB' | 'kbppTotal';

export function DataPuskesmasView({ records, sheetName = 'KB' }: DataPuskesmasViewProps) {
  const [group, setGroup] = useState<ColumnGroup>('ringkasan');
  const [sortKey, setSortKey] = useState<SortKey>('namaPuskesmas');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'namaPuskesmas' ? 'asc' : 'desc');
    }
  };

  const sorted = useMemo(() => {
    return [...records].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortDir === 'asc' ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });
  }, [records, sortKey, sortDir]);

  const sortHeader = (label: string, key: SortKey, align: 'left' | 'right' = 'right') => (
    <th
      className={`px-4 py-3 whitespace-nowrap ${align === 'right' ? 'text-right' : 'text-left'}`}
    >
      <button
        type="button"
        onClick={() => toggleSort(key)}
        className={`inline-flex items-center gap-1 font-semibold hover:text-[#2563EB] ${
          align === 'right' ? 'flex-row-reverse' : ''
        }`}
      >
        <span>{label}</span>
        <ArrowUpDown className="w-3 h-3 opacity-60" />
      </button>
    </th>
  );

  return (
    <div className="space-y-5">
      <div className="nexus-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Tabel Data Puskesmas (Sheet &ldquo;{sheetName}&rdquo;)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {records.length} baris data aktif · Header 2 baris dilewati (mulai baris ke-3)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGroup(g.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    group === g.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={records.length === 0}
              onClick={() =>
                exportRecordsToCSV(
                  sorted,
                  `laporan-kb-puskesmas-${new Date().toISOString().slice(0, 10)}.csv`
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-xl hover:bg-[#1D4ED8] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh CSV
            </button>
          </div>
        </div>

        {records.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Tidak ada baris data Puskesmas untuk ditampilkan.
          </div>
        ) : (
          <div className="overflow-x-auto nexus-scroll">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Kode (B)</th>
                  <th className="px-4 py-3 sticky left-0 bg-slate-50 z-10 min-w-[200px]">
                    <button
                      type="button"
                      onClick={() => toggleSort('namaPuskesmas')}
                      className="inline-flex items-center gap-1 font-semibold hover:text-[#2563EB]"
                    >
                      <span>Nama Puskesmas (C)</span>
                      <ArrowUpDown className="w-3 h-3 opacity-60" />
                    </button>
                  </th>

                  {group === 'ringkasan' && (
                    <>
                      {sortHeader('Skrining (F)', 'skriningTotal')}
                      <th className="px-4 py-3 text-right whitespace-nowrap">PUS 4T (M/N)</th>
                      {sortHeader('KB Baru (O)', 'kbBaru')}
                      {sortHeader('Modern (P)', 'kbModern')}
                      {sortHeader('KBPP (AC)', 'kbppTotal')}
                      {sortHeader('MKJP (AW)', 'mkjpTotal')}
                      {sortHeader('Drop Out (AB)', 'dropOutKB')}
                      <th className="px-4 py-3 whitespace-nowrap">Skrining (AU)</th>
                    </>
                  )}

                  {group === 'pus' && (
                    <>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Kescatin (D)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Fasyankes (E)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Total Skrining (F)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Tdk Ingin Hamil (G)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Tanpa KB (H)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Berencana (I)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Risiko Kes (J)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Risiko KB (K)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">HIV/Sif/HepB (L)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">4T (M)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">4T Pakai KB (N)</th>
                    </>
                  )}

                  {group === 'modern' && (
                    <>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Total Modern (P)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Kondom (Q)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">PIL (R)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Suntik (S)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">AKDR (T)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Implan (U)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">MOW (V)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">MOP (W)</th>
                    </>
                  )}

                  {group === 'risiko' && (
                    <>
                      <th className="px-4 py-3 text-right whitespace-nowrap">MAL (X)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Komplikasi (Y)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Kegagalan (Z)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Efek Samping (AA)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Drop Out (AB)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">KBPP Total (AC)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">KBPK Total (AL)</th>
                    </>
                  )}

                  {group === 'mkjp' && (
                    <>
                      <th className="px-4 py-3 whitespace-nowrap">Skrining Layak (AU)</th>
                      <th className="px-4 py-3 whitespace-nowrap">Kespro Catin (AV)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">MKJP Total (AW)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Implan (AX)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">IUD (AY)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">MOW (AZ)</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">MOP (BA)</th>
                    </>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 tabular-nums text-[13px]">
                {sorted.map((r) => (
                  <tr
                    key={`${r.rowNumber}-${r.kodePuskesmas}`}
                    className="group hover:bg-blue-50/35 transition-colors"
                  >
                    <td className="px-4 py-2.5 text-slate-500 font-mono text-xs whitespace-nowrap">
                      {r.kodePuskesmas || '-'}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900 sticky left-0 bg-white group-hover:bg-blue-50/35 whitespace-nowrap">
                      {r.namaPuskesmas}
                    </td>

                    {group === 'ringkasan' && (
                      <>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.skriningTotal)}</td>
                        <td className="px-4 py-2.5 text-right text-slate-700">
                          {formatNumber(r.pus4T)} / {formatNumber(r.pus4TPakaiKB)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-[#2563EB]">
                          {formatNumber(r.kbBaru)}
                        </td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.kbModern)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.kbppTotal)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.mkjpTotal)}</td>
                        <td
                          className={`px-4 py-2.5 text-right font-medium ${
                            r.dropOutKB > 0 ? 'text-amber-700' : 'text-slate-600'
                          }`}
                        >
                          {formatNumber(r.dropOutKB)}
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">
                          {r.statusSkriningLayakHamil || '-'}
                        </td>
                      </>
                    )}

                    {group === 'pus' && (
                      <>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.skriningKescatin)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.skriningFasyankes)}</td>
                        <td className="px-4 py-2.5 text-right font-semibold">{formatNumber(r.skriningTotal)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.tidakInginHamilTotal)}</td>
                        <td className="px-4 py-2.5 text-right text-rose-700 font-medium">
                          {formatNumber(r.tidakInginHamilTanpaKB)}
                        </td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.berencanaHamilTotal)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.berencanaRisikoKesehatan)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.berencanaRisikoPakaiKB)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.pusLakiHIVSifilisHepB)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.pus4T)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.pus4TPakaiKB)}</td>
                      </>
                    )}

                    {group === 'modern' && (
                      <>
                        <td className="px-4 py-2.5 text-right font-semibold text-[#2563EB]">
                          {formatNumber(r.kbModern)}
                        </td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.modernDetail.kondom)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.modernDetail.pil)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.modernDetail.suntik)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.modernDetail.akdr)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.modernDetail.implan)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.modernDetail.mow)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.modernDetail.mop)}</td>
                      </>
                    )}

                    {group === 'risiko' && (
                      <>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.mal)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.komplikasiKB)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.kegagalanKB)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.efekSampingKB)}</td>
                        <td className="px-4 py-2.5 text-right text-amber-700 font-medium">
                          {formatNumber(r.dropOutKB)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold">{formatNumber(r.kbppTotal)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.kbpkTotal)}</td>
                      </>
                    )}

                    {group === 'mkjp' && (
                      <>
                        <td className="px-4 py-2.5">{r.statusSkriningLayakHamil || '-'}</td>
                        <td className="px-4 py-2.5">{r.statusKesproCatin || '-'}</td>
                        <td className="px-4 py-2.5 text-right font-semibold text-[#2563EB]">
                          {formatNumber(r.mkjpTotal)}
                        </td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.mkjpImplan)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.mkjpIud)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.mkjpMow)}</td>
                        <td className="px-4 py-2.5 text-right">{formatNumber(r.mkjpMop)}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
