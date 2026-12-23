import { useState } from 'react';
import {
  FileSpreadsheet,
  HeartPulse,
  ShieldCheck,
  Code2,
  Copy,
  Check,
  Download,
  X,
} from 'lucide-react';
import { GoogleSignInButton } from './GoogleSignInButton';
import { buildGasCodeGs, buildGasIndexHtml } from '../lib/gasTemplates';

interface SignedOutScreenProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

const downloadFile = (filename: string, content: string, type: string) => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export function SignedOutScreen({ onSignIn, isSigningIn, notice }: SignedOutScreenProps) {
  const [showGasModal, setShowGasModal] = useState(false);
  const [gasTab, setGasTab] = useState<'code' | 'html'>('code');
  const [copied, setCopied] = useState(false);

  const codeContent = gasTab === 'code' ? buildGasCodeGs() : buildGasIndexHtml();

  const handleCopy = async () => {
    await navigator.clipboard.writeText(codeContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Minimal Header */}
      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center text-white">
            <HeartPulse className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">KB Nexus</span>
        </div>

        <button
          type="button"
          onClick={() => setShowGasModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Code2 className="w-4 h-4 text-[#2563EB]" />
          Kode GAS (Code.gs)
        </button>
      </header>

      {/* Main Connect Hero */}
      <main className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Panel: Auth & Value */}
          <div className="lg:col-span-7 nexus-card p-8 md:p-10 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#2563EB] mb-3">
                Sistem Pelaporan KB · Dinas Kesehatan Kabupaten Serang
              </p>
              <h1
                className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Analitik Laporan KB Puskesmas langsung dari Google Sheets
              </h1>
              <p className="text-sm md:text-base text-slate-600 leading-relaxed mt-4 max-w-xl">
                Hubungkan akun Google Anda untuk mencari dan membaca file spreadsheet{' '}
                <span className="font-semibold text-slate-800">LAPORAN KB</span> pada sheet{' '}
                <span className="font-semibold text-slate-800">&ldquo;KB&rdquo;</span> secara
                otomatis. Seluruh metrik KB Baru, mCPR, MKJP, KBPP, dan peringatan operasional
                dihitung langsung dari data aktual Anda.
              </p>

              <div className="mt-8 space-y-3 border-t border-slate-100 pt-6">
                <div className="flex items-start gap-3">
                  <FileSpreadsheet className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                  <p className="text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">Google Sheets</span> — Membaca
                    kolom A hingga BA mulai baris ke-3 dengan akses hanya-baca.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-4 h-4 text-[#2563EB] mt-0.5 shrink-0" />
                  <p className="text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">Google Drive Metadata</span> —
                    Menampilkan daftar file spreadsheet milik Anda untuk memilih laporan tanpa
                    mengubah isi file.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100">
              {notice && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
                >
                  {notice}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                <GoogleSignInButton onClick={onSignIn} loading={isSigningIn} />
                <span className="text-xs text-slate-500">
                  Akses aman · Tidak ada data yang disimpan ke server eksternal
                </span>
              </div>
            </div>
          </div>

          {/* Right Panel: Sheet Schema Mapping Reference (no fake metrics) */}
          <div className="lg:col-span-5 nexus-card p-8 flex flex-col justify-between bg-white">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Struktur Sheet &ldquo;KB&rdquo; yang Didukung
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Header 2 baris (Baris 1–2) · Data Puskesmas mulai baris ke-3
              </p>

              <dl className="mt-6 divide-y divide-slate-100 text-xs">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-mono font-semibold text-slate-700">Kolom A–C</dt>
                  <dd className="text-slate-600 text-right">No, Kode &amp; Nama Puskesmas</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-mono font-semibold text-slate-700">Kolom D–F</dt>
                  <dd className="text-slate-600 text-right">Skrining Layak Hamil (Kescatin / Fasyankes)</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-mono font-semibold text-slate-700">Kolom G–K</dt>
                  <dd className="text-slate-600 text-right">PUS Tidak Ingin Hamil &amp; Berencana Hamil</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-mono font-semibold text-slate-700">Kolom L–N</dt>
                  <dd className="text-slate-600 text-right">HIV/Sifilis/HepB &amp; PUS 4T</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-mono font-semibold text-slate-700">Kolom O–W</dt>
                  <dd className="text-slate-600 text-right">KB Baru, mCPR &amp; 7 Metode Modern</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-mono font-semibold text-slate-700">Kolom X–AB</dt>
                  <dd className="text-slate-600 text-right">MAL, Komplikasi, Kegagalan, Efek Samping, Drop Out</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-mono font-semibold text-slate-700">Kolom AC–AT</dt>
                  <dd className="text-slate-600 text-right">Rincian KBPP &amp; KBPK</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-mono font-semibold text-slate-700">Kolom AU–BA</dt>
                  <dd className="text-slate-600 text-right">Status Ya/Tidak &amp; Rincian MKJP</dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">Perlu deploy ke Google Apps Script?</span>
              <button
                type="button"
                onClick={() => setShowGasModal(true)}
                className="text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap shrink-0"
              >
                Buka Kode GAS
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Optional GAS Code Modal accessible before or after login */}
      {showGasModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Kode Google Apps Script"
        >
          <div className="w-full max-w-4xl max-h-[88vh] bg-white rounded-2xl shadow-xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Kode Lengkap Google Apps Script (GAS)
                </h2>
                <p className="text-xs text-slate-500">
                  Pisahkan menjadi file <span className="font-mono">Code.gs</span> dan{' '}
                  <span className="font-mono">Index.html</span> di editor Apps Script Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGasModal(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Tutup dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                <button
                  type="button"
                  onClick={() => setGasTab('code')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    gasTab === 'code' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Code.gs
                </button>
                <button
                  type="button"
                  onClick={() => setGasTab('html')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    gasTab === 'html' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Index.html
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Tersalin' : 'Salin Kode'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      gasTab === 'code' ? 'Code.gs' : 'Index.html',
                      codeContent,
                      gasTab === 'code' ? 'text/plain;charset=utf-8' : 'text/html;charset=utf-8'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh {gasTab === 'code' ? 'Code.gs' : 'Index.html'}
                </button>
              </div>
            </div>

            <pre className="flex-1 overflow-auto p-6 bg-slate-950 text-slate-100 text-xs font-mono leading-relaxed nexus-scroll">
              <code>{codeContent}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
