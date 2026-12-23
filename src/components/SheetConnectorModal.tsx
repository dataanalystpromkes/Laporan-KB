import { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  Search,
  X,
  ArrowRight,
  Link2,
  RefreshCw,
} from 'lucide-react';
import { ActiveSheetConfig, DriveSpreadsheetFile, SpreadsheetMeta } from '../types/kb';
import {
  extractSpreadsheetId,
  fetchSpreadsheetMeta,
  listUserSpreadsheets,
  pickPreferredSheetName,
  UnauthorizedError,
} from '../lib/sheetsApi';

interface SheetConnectorModalProps {
  accessToken: string;
  isOpen: boolean;
  canClose: boolean;
  activeConfig: ActiveSheetConfig | null;
  onClose: () => void;
  onSelectSheet: (spreadsheetId: string, spreadsheetTitle: string, sheetName: string) => void;
  onUnauthorized: () => void;
}

export function SheetConnectorModal({
  accessToken,
  isOpen,
  canClose,
  activeConfig,
  onClose,
  onSelectSheet,
  onUnauthorized,
}: SheetConnectorModalProps) {
  const [files, setFiles] = useState<DriveSpreadsheetFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [selectedMeta, setSelectedMeta] = useState<SpreadsheetMeta | null>(null);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [chosenSheetName, setChosenSheetName] = useState<string>('');

  const loadFiles = async (query = '') => {
    setLoadingFiles(true);
    setError(null);
    try {
      const list = await listUserSpreadsheets(accessToken, query);
      setFiles(list);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar Google Sheets.');
    } finally {
      setLoadingFiles(false);
    }
  };

  useEffect(() => {
    if (isOpen && accessToken) {
      loadFiles('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, accessToken]);

  const inspectSpreadsheet = async (spreadsheetId: string) => {
    setLoadingMeta(true);
    setError(null);
    try {
      const meta = await fetchSpreadsheetMeta(accessToken, spreadsheetId);
      setSelectedMeta(meta);
      setChosenSheetName(pickPreferredSheetName(meta.sheetNames));
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Tidak dapat membuka spreadsheet tersebut. Pastikan Anda memiliki akses baca.'
      );
    } finally {
      setLoadingMeta(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractSpreadsheetId(manualInput);
    if (!id) {
      setError('Masukkan URL Google Sheets atau Spreadsheet ID yang valid.');
      return;
    }
    await inspectSpreadsheet(id);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pilih Sumber Data Google Sheets"
    >
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Pilih Sumber Data Google Sheets
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Pilih file <span className="font-semibold text-slate-700">LAPORAN KB</span> dari
              Google Drive Anda atau tempel tautan spreadsheet.
            </p>
          </div>
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-6 overflow-y-auto nexus-scroll space-y-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              {error}
            </div>
          )}

          {/* Step 2: Sheet Tab Picker after selecting a spreadsheet */}
          {selectedMeta ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#2563EB]">Spreadsheet terpilih</div>
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {selectedMeta.title}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMeta(null)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  Ganti File
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Pilih Nama Tab Sheet (default otomatis mencari &ldquo;KB&rdquo;)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedMeta.sheetNames.map((name) => {
                    const active = chosenSheetName === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setChosenSheetName(name)}
                        className={`px-4 py-3 rounded-xl border text-left text-sm font-medium transition-colors ${
                          active
                            ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedMeta(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  disabled={!chosenSheetName}
                  onClick={() =>
                    onSelectSheet(selectedMeta.spreadsheetId, selectedMeta.title, chosenSheetName)
                  }
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-xl hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  Muat Dashboard
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Manual URL / ID input */}
              <form onSubmit={handleManualSubmit} className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Tempel URL atau ID Google Sheets
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={manualInput}
                      onChange={(e) => setManualInput(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/..."
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2563EB]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loadingMeta || !manualInput.trim()}
                    className="px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-xl hover:bg-[#1D4ED8] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {loadingMeta ? 'Memeriksa...' : 'Buka'}
                  </button>
                </div>
              </form>

              {/* Drive Spreadsheet Browser */}
              <div className="space-y-3 border-t border-slate-100 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Daftar Google Sheets di Drive Anda
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            loadFiles(searchQuery);
                          }
                        }}
                        placeholder="Cari LAPORAN KB..."
                        className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => loadFiles(searchQuery)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      title="Cari / Muat Ulang"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                </div>

                {loadingFiles || loadingMeta ? (
                  <div className="space-y-2 py-2">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
                    ))}
                  </div>
                ) : files.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                    <FileSpreadsheet className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-slate-700">
                      Tidak ada Google Sheets ditemukan
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Jika file Anda berformat <span className="font-mono">.xlsx</span>, simpan
                      sebagai Google Sheets di Drive lalu muat ulang, atau tempel URL/ID di atas.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {files.map((file) => {
                      const isCurrent = activeConfig?.spreadsheetId === file.id;
                      const dateLabel = file.modifiedTime
                        ? new Date(file.modifiedTime).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '';
                      return (
                        <button
                          key={file.id}
                          type="button"
                          onClick={() => inspectSpreadsheet(file.id)}
                          className="w-full px-4 py-3 flex items-center justify-between gap-4 hover:bg-blue-50/50 transition-colors text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                              <FileSpreadsheet className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-slate-900 truncate">
                                {file.name}
                              </div>
                              <div className="text-xs text-slate-500 flex items-center gap-2">
                                {dateLabel && <span>Diubah {dateLabel}</span>}
                                {file.ownerName && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="truncate">{file.ownerName}</span>
                                  </>
                                )}
                                {isCurrent && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-[#2563EB] font-medium">Aktif</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
