import { useState } from 'react';
import { FileSpreadsheet, RefreshCw, RotateCcw, Check } from 'lucide-react';
import {
  ActiveSheetConfig,
  AlertThresholds,
  DEFAULT_ALERT_THRESHOLDS,
} from '../types/kb';

interface PengaturanViewProps {
  activeConfig: ActiveSheetConfig | null;
  thresholds: AlertThresholds;
  onSaveThresholds: (next: AlertThresholds) => void;
  onOpenConnector: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export function PengaturanView({
  activeConfig,
  thresholds,
  onSaveThresholds,
  onOpenConnector,
  onRefresh,
  isRefreshing,
}: PengaturanViewProps) {
  const [draft, setDraft] = useState<AlertThresholds>(thresholds);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveThresholds(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleReset = () => {
    setDraft(DEFAULT_ALERT_THRESHOLDS);
    onSaveThresholds(DEFAULT_ALERT_THRESHOLDS);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* Active Google Sheet Source */}
      <div className="nexus-card p-6 space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">Sumber Data Google Sheets</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Spreadsheet aktif yang sedang dibaca untuk seluruh grafik dashboard
          </p>
        </div>

        <dl className="divide-y divide-slate-100 text-sm">
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-slate-500">Nama File</dt>
            <dd className="font-semibold text-slate-900 text-right">
              {activeConfig?.spreadsheetTitle || 'Belum dipilih'}
            </dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-slate-500">Nama Tab Sheet</dt>
            <dd className="font-mono font-semibold text-[#2563EB]">
              {activeConfig?.sheetName || '-'}
            </dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-slate-500">Spreadsheet ID</dt>
            <dd className="font-mono text-xs text-slate-700 truncate max-w-[260px]">
              {activeConfig?.spreadsheetId || '-'}
            </dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-slate-500">Sinkronisasi Terakhir</dt>
            <dd className="text-slate-700 tabular-nums">
              {activeConfig?.lastSyncedAt || '-'}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={onOpenConnector}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-xl hover:bg-[#1D4ED8]"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Ganti Spreadsheet / Sheet
          </button>
          <button
            type="button"
            disabled={!activeConfig || isRefreshing}
            onClick={onRefresh}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Sinkronkan Ulang
          </button>
        </div>
      </div>

      {/* Alert Threshold Preferences */}
      <form onSubmit={handleSave} className="nexus-card p-6 space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Ambang Batas Peringatan Operasional
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tersimpan secara lokal di browser untuk mengatur sensitivitas alert di dashboard
          </p>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">
              Batas Peringatan Rasio Drop Out KB (% terhadap KB Modern)
            </span>
            <input
              type="number"
              min={1}
              max={100}
              step={0.5}
              value={draft.dropOutRateWarning}
              onChange={(e) =>
                setDraft({ ...draft, dropOutRateWarning: Number(e.target.value) || 0 })
              }
              className="mt-1.5 w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2563EB]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700">
              Batas Peringatan PUS 4T Belum Pakai KB (jumlah PUS)
            </span>
            <input
              type="number"
              min={1}
              value={draft.pus4TUnservedWarning}
              onChange={(e) =>
                setDraft({ ...draft, pus4TUnservedWarning: Number(e.target.value) || 0 })
              }
              className="mt-1.5 w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2563EB]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700">
              Batas Peringatan PUS Tidak Ingin Hamil Tanpa KB (jumlah PUS)
            </span>
            <input
              type="number"
              min={1}
              value={draft.unmetNeedWarning}
              onChange={(e) =>
                setDraft({ ...draft, unmetNeedWarning: Number(e.target.value) || 0 })
              }
              className="mt-1.5 w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2563EB]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700">
              Batas Peringatan Efek Samping / Komplikasi / Kegagalan (kejadian)
            </span>
            <input
              type="number"
              min={1}
              value={draft.sideEffectsWarning}
              onChange={(e) =>
                setDraft({ ...draft, sideEffectsWarning: Number(e.target.value) || 0 })
              }
              className="mt-1.5 w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2563EB]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-xl hover:bg-[#1D4ED8]"
            >
              Simpan Pengaturan
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <Check className="w-4 h-4" />
              Tersimpan
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
