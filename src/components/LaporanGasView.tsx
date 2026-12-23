import { useState } from 'react';
import { Copy, Check, Download, Printer, FileSpreadsheet, Code2 } from 'lucide-react';
import { ActiveSheetConfig, AggregatedMetrics, PuskesmasKBRecord } from '../types/kb';
import { buildGasCodeGs, buildGasIndexHtml } from '../lib/gasTemplates';
import { exportRecordsToCSV, formatNumber, formatPercent } from '../lib/analytics';

interface LaporanGasViewProps {
  records: PuskesmasKBRecord[];
  metrics: AggregatedMetrics;
  activeConfig: ActiveSheetConfig | null;
}

const downloadTextFile = (filename: string, content: string, mime: string) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export function LaporanGasView({ records, metrics, activeConfig }: LaporanGasViewProps) {
  const [subTab, setSubTab] = useState<'gas' | 'ringkasan'>('gas');
  const [gasFile, setGasFile] = useState<'code' | 'html'>('code');
  const [copied, setCopied] = useState(false);

  const activeCode =
    gasFile === 'code' ? buildGasCodeGs(activeConfig) : buildGasIndexHtml();

  const handleCopy = async () => {
    await navigator.clipboard.writeText(activeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => setSubTab('gas')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
              subTab === 'gas' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Code2 className="w-4 h-4 text-[#2563EB]" />
            Kode Google Apps Script
          </button>
          <button
            type="button"
            onClick={() => setSubTab('ringkasan')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
              subTab === 'ringkasan' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Ringkasan Eksekutif &amp; Ekspor
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak Laporan
          </button>
          <button
            type="button"
            disabled={records.length === 0}
            onClick={() =>
              exportRecordsToCSV(
                records,
                `rekap-laporan-kb-${new Date().toISOString().slice(0, 10)}.csv`
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-xl hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor CSV
          </button>
        </div>
      </div>

      {subTab === 'gas' ? (
        <div className="nexus-card overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Kode Web App Google Apps Script (Code.gs &amp; Index.html)
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {activeConfig
                  ? `Otomatis disesuaikan dengan Spreadsheet ID aktif & sheet "${activeConfig.sheetName}".`
                  : 'Siap ditempel ke editor Apps Script dari Google Sheets LAPORAN KB Anda.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setGasFile('code')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    gasFile === 'code' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Code.gs
                </button>
                <button
                  type="button"
                  onClick={() => setGasFile('html')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    gasFile === 'html' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Index.html
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Tersalin' : 'Salin'}
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    gasFile === 'code' ? 'Code.gs' : 'Index.html',
                    activeCode,
                    gasFile === 'code' ? 'text/plain;charset=utf-8' : 'text/html;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8]"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh {gasFile === 'code' ? 'Code.gs' : 'Index.html'}
              </button>
            </div>
          </div>

          <div className="px-6 py-3 bg-blue-50/60 border-b border-slate-100 text-xs text-slate-700 flex flex-wrap gap-x-6 gap-y-1">
            <span>
              <strong>1.</strong> Buka Google Sheets &gt; Ekstensi &gt; Apps Script
            </span>
            <span>
              <strong>2.</strong> Tempel ke <span className="font-mono">Code.gs</span> &amp; buat file HTML <span className="font-mono">Index</span>
            </span>
            <span>
              <strong>3.</strong> Deploy &gt; New deployment &gt; Web app
            </span>
          </div>

          <pre className="p-6 bg-slate-950 text-slate-100 text-xs font-mono leading-relaxed overflow-auto max-h-[580px] nexus-scroll">
            <code>{activeCode}</code>
          </pre>
        </div>
      ) : (
        <div className="nexus-card p-8 space-y-6">
          <div className="border-b border-slate-200 pb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Ringkasan Eksekutif Laporan KB Puskesmas
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Sumber: {activeConfig?.spreadsheetTitle || '-'} · Sheet &ldquo;
                {activeConfig?.sheetName || 'KB'}&rdquo; · {metrics.puskesmasCount} Puskesmas
              </p>
            </div>
            <span className="text-xs text-slate-500 tabular-nums">
              Dicetak {new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50">
              <div className="text-xs text-slate-500">Peserta KB Baru (O)</div>
              <div className="text-xl font-bold tabular-nums mt-1">
                {formatNumber(metrics.totalKBBaru)}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50">
              <div className="text-xs text-slate-500">KB Modern / mCPR (P)</div>
              <div className="text-xl font-bold tabular-nums mt-1">
                {formatNumber(metrics.totalKBModern)} ({formatPercent(metrics.persenModernTerhadapPUS)})
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50">
              <div className="text-xs text-slate-500">Peserta MKJP (AW)</div>
              <div className="text-xl font-bold tabular-nums mt-1">
                {formatNumber(metrics.totalMKJP)}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50">
              <div className="text-xs text-slate-500">PUS 4T Belum KB (M–N)</div>
              <div className="text-xl font-bold tabular-nums mt-1 text-rose-700">
                {formatNumber(metrics.pus4TBelumKB)}
              </div>
            </div>
          </div>

          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-600">Total Skrining Layak Hamil (Kolom F)</dt>
              <dd className="font-semibold tabular-nums">{formatNumber(metrics.skriningTotal)}</dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-600">PUS Tidak Ingin Hamil Tanpa KB (Kolom H)</dt>
              <dd className="font-semibold tabular-nums">{formatNumber(metrics.tidakInginHamilTanpaKB)}</dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-600">KB Pasca Persalinan / KBPP (Kolom AC)</dt>
              <dd className="font-semibold tabular-nums">{formatNumber(metrics.kbppTotal)}</dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-600">KB Pasca Keguguran / KBPK (Kolom AL)</dt>
              <dd className="font-semibold tabular-nums">{formatNumber(metrics.kbpkTotal)}</dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-600">Drop Out KB (Kolom AB)</dt>
              <dd className="font-semibold tabular-nums">{formatNumber(metrics.dropOutKB)}</dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-600">Puskesmas Melaksanakan Skrining = Ya (Kolom AU)</dt>
              <dd className="font-semibold tabular-nums">
                {metrics.skriningYaCount} / {metrics.puskesmasCount} ({formatPercent(metrics.persenPuskesmasSkriningYa)})
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-slate-600">Puskesmas Pelayanan Kespro Catin = Ya (Kolom AV)</dt>
              <dd className="font-semibold tabular-nums">
                {metrics.kesproCatinYaCount} / {metrics.puskesmasCount} ({formatPercent(metrics.persenPuskesmasKesproYa)})
              </dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}
