import { ActiveSheetConfig } from '../types/kb';

export function buildGasCodeGs(config?: ActiveSheetConfig | null): string {
  const spreadsheetId = config?.spreadsheetId || '';
  const sheetName = config?.sheetName || 'KB';

  return `/**
 * KB Nexus - Backend Google Apps Script (Code.gs)
 * Sistem Pelaporan KB Puskesmas - Membaca Sheet "${sheetName}" (Header 2 baris, data mulai baris 3)
 *
 * Cara Penggunaan:
 * 1. Buka Google Sheets LAPORAN KB Anda.
 * 2. Klik menu Ekstensi (Extensions) > Apps Script.
 * 3. Tempel file ini sebagai Code.gs dan file Index.html sebagai HTML file bernama "Index".
 * 4. Jika dijalankan sebagai standalone script, isi SPREADSHEET_ID di bawah ini.
 * 5. Klik Deploy > New deployment > Web app (Execute as: Me, Who has access: sesuai kebutuhan).
 */

const CONFIG = {
  SPREADSHEET_ID: '${spreadsheetId}', // Kosongkan jika script terikat langsung di Google Sheets
  SHEET_NAME: '${sheetName}',
  DATA_START_ROW: 3, // Baris 1 & 2 adalah header
  TOTAL_COLUMNS: 53  // Kolom A sampai BA
};

/**
 * Render halaman web utama KB Nexus (Index.html)
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('KB Nexus - Dashboard Analitik Laporan KB Puskesmas')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Helper aman untuk mengonversi nilai sel menjadi angka (Number)
 */
function toNumber_(val) {
  if (typeof val === 'number') {
    return isFinite(val) ? val : 0;
  }
  if (val === null || val === undefined) return 0;
  var str = String(val).trim();
  if (!str || str === '-' || str === '—') return 0;

  var hasDot = str.indexOf('.') !== -1;
  var hasComma = str.indexOf(',') !== -1;
  var normalized = str.replace(/\\s+/g, '');

  if (hasDot && hasComma) {
    if (normalized.lastIndexOf(',') > normalized.lastIndexOf('.')) {
      normalized = normalized.replace(/\\./g, '').replace(',', '.');
    } else {
      normalized = normalized.replace(/,/g, '');
    }
  } else if (hasComma && !hasDot) {
    var parts = normalized.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      normalized = normalized.replace(',', '.');
    } else {
      normalized = normalized.replace(/,/g, '');
    }
  } else if (hasDot && !hasComma) {
    var dotParts = normalized.split('.');
    if (dotParts.length > 2 || (dotParts.length === 2 && dotParts[1].length === 3)) {
      normalized = normalized.replace(/\\./g, '');
    }
  }

  var num = Number(normalized.replace(/[^0-9.-]/g, ''));
  return isFinite(num) ? num : 0;
}

/**
 * Helper normalisasi nilai Ya / Tidak
 */
function toYesNo_(val) {
  var str = String(val === null || val === undefined ? '' : val).trim();
  var lower = str.toLowerCase();
  if (lower === 'ya' || lower === 'yes' || lower === 'y' || lower === '1' || lower === 'true') {
    return 'Ya';
  }
  if (lower === 'tidak' || lower === 'no' || lower === 't' || lower === '0' || lower === 'false') {
    return 'Tidak';
  }
  return str || 'Tidak';
}

/**
 * Membaca data dari Sheet "KB" mulai baris 3 (kolom A - BA)
 * dan mengembalikan JSON terstruktur untuk frontend via google.script.run
 */
function getDashboardData() {
  try {
    var ss = CONFIG.SPREADSHEET_ID
      ? SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID)
      : SpreadsheetApp.getActiveSpreadsheet();

    if (!ss) {
      return {
        ok: false,
        error: 'Spreadsheet tidak ditemukan. Pastikan script terhubung ke Google Sheets atau isi CONFIG.SPREADSHEET_ID.',
        records: [],
        meta: { spreadsheetTitle: '', sheetName: CONFIG.SHEET_NAME, totalRows: 0 }
      };
    }

    var sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
    if (!sheet) {
      var available = ss.getSheets().map(function(s) { return s.getName(); }).join(', ');
      return {
        ok: false,
        error: 'Sheet "' + CONFIG.SHEET_NAME + '" tidak ditemukan. Sheet tersedia: ' + available,
        records: [],
        meta: { spreadsheetTitle: ss.getName(), sheetName: CONFIG.SHEET_NAME, totalRows: 0 }
      };
    }

    var lastRow = sheet.getLastRow();
    if (lastRow < CONFIG.DATA_START_ROW) {
      return {
        ok: true,
        records: [],
        meta: {
          spreadsheetTitle: ss.getName(),
          sheetName: sheet.getName(),
          totalRows: 0,
          updatedAt: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm')
        }
      };
    }

    var numRows = lastRow - CONFIG.DATA_START_ROW + 1;
    var values = sheet.getRange(CONFIG.DATA_START_ROW, 1, numRows, CONFIG.TOTAL_COLUMNS).getValues();
    var records = [];

    for (var i = 0; i < values.length; i++) {
      var row = values[i];
      var noRaw = String(row[0] || '').trim();
      var kode = String(row[1] || '').trim();
      var nama = String(row[2] || '').trim();

      if (!nama) continue;
      var upperName = nama.toUpperCase();
      var upperNo = noRaw.toUpperCase();
      if (
        upperName === 'JUMLAH' ||
        upperName === 'TOTAL' ||
        upperName.indexOf('TOTAL ') === 0 ||
        upperName.indexOf('JUMLAH ') === 0 ||
        upperNo === 'TOTAL' ||
        upperNo === 'JUMLAH'
      ) {
        continue;
      }

      records.push({
        rowNumber: i + CONFIG.DATA_START_ROW,
        no: noRaw || String(records.length + 1),
        kodePuskesmas: kode,
        namaPuskesmas: nama,

        // Kolom D - F: PUS Skrining Layak Hamil
        skriningKescatin: toNumber_(row[3]),
        skriningFasyankes: toNumber_(row[4]),
        skriningTotal: toNumber_(row[5]),

        // Kolom G - H: PUS Tidak Ingin Hamil
        tidakInginHamilTotal: toNumber_(row[6]),
        tidakInginHamilTanpaKB: toNumber_(row[7]),

        // Kolom I - K: PUS Berencana Hamil
        berencanaHamilTotal: toNumber_(row[8]),
        berencanaRisikoKesehatan: toNumber_(row[9]),
        berencanaRisikoPakaiKB: toNumber_(row[10]),

        // Kolom L - N
        pusLakiHIVSifilisHepB: toNumber_(row[11]),
        pus4T: toNumber_(row[12]),
        pus4TPakaiKB: toNumber_(row[13]),

        // Kolom O - P
        kbBaru: toNumber_(row[14]),
        kbModern: toNumber_(row[15]),

        // Kolom Q - W: Metode KB Modern
        modernDetail: {
          kondom: toNumber_(row[16]),
          pil: toNumber_(row[17]),
          suntik: toNumber_(row[18]),
          akdr: toNumber_(row[19]),
          implan: toNumber_(row[20]),
          mow: toNumber_(row[21]),
          mop: toNumber_(row[22])
        },

        // Kolom X - AB
        mal: toNumber_(row[23]),
        komplikasiKB: toNumber_(row[24]),
        kegagalanKB: toNumber_(row[25]),
        efekSampingKB: toNumber_(row[26]),
        dropOutKB: toNumber_(row[27]),

        // Kolom AC - AK: KBPP
        kbppTotal: toNumber_(row[28]),
        kbppDetail: {
          kondom: toNumber_(row[29]),
          pil: toNumber_(row[30]),
          suntik: toNumber_(row[31]),
          akdr: toNumber_(row[32]),
          implan: toNumber_(row[33]),
          mow: toNumber_(row[34]),
          mop: toNumber_(row[35]),
          mal: toNumber_(row[36])
        },

        // Kolom AL - AT: KBPK
        kbpkTotal: toNumber_(row[37]),
        kbpkDetail: {
          kondom: toNumber_(row[38]),
          pil: toNumber_(row[39]),
          suntik: toNumber_(row[40]),
          akdr: toNumber_(row[41]),
          implan: toNumber_(row[42]),
          mow: toNumber_(row[43]),
          mop: toNumber_(row[44]),
          mal: toNumber_(row[45])
        },

        // Kolom AU - AV
        statusSkriningLayakHamil: toYesNo_(row[46]),
        statusKesproCatin: toYesNo_(row[47]),

        // Kolom AW - BA: MKJP
        mkjpTotal: toNumber_(row[48]),
        mkjpImplan: toNumber_(row[49]),
        mkjpIud: toNumber_(row[50]),
        mkjpMow: toNumber_(row[51]),
        mkjpMop: toNumber_(row[52])
      });
    }

    return {
      ok: true,
      records: records,
      meta: {
        spreadsheetTitle: ss.getName(),
        sheetName: sheet.getName(),
        totalRows: records.length,
        updatedAt: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm')
      }
    };
  } catch (err) {
    return {
      ok: false,
      error: 'Terjadi kesalahan saat membaca sheet: ' + (err && err.message ? err.message : String(err)),
      records: [],
      meta: { spreadsheetTitle: '', sheetName: CONFIG.SHEET_NAME, totalRows: 0 }
    };
  }
}
`;
}

export function buildGasIndexHtml(): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KB Nexus - Analytics Laporan KB Puskesmas</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"></script>
  <script src="https://unpkg.com/lucide@latest"></script>
  <style>
    body {
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      background-color: #F8FAFC;
      color: #0F172A;
    }
    .tabular-nums { font-variant-numeric: tabular-nums; }
    .nexus-card {
      background: #FFFFFF;
      border-radius: 1rem;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px rgba(15, 23, 42, 0.03);
    }
  </style>
</head>
<body class="min-h-screen flex bg-[#F8FAFC] text-slate-900">

  <!-- Sidebar Kiri -->
  <aside id="sidebar" class="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200/80 z-30">
    <div class="h-20 flex items-center gap-3 px-6 border-b border-slate-100">
      <div class="w-10 h-10 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shadow-sm">
        <i data-lucide="heart-pulse" class="w-5 h-5"></i>
      </div>
      <div>
        <div class="text-lg font-bold tracking-tight text-slate-900 leading-tight">KB Nexus</div>
        <div class="text-xs text-slate-500">Laporan KB Puskesmas</div>
      </div>
    </div>

    <nav class="flex-1 px-4 py-6 space-y-1">
      <button onclick="switchTab('dashboard')" data-tab="dashboard" class="nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium bg-blue-50 text-[#2563EB]">
        <i data-lucide="layout-dashboard" class="w-4 h-4"></i> Dashboard
      </button>
      <button onclick="switchTab('data')" data-tab="data" class="nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900">
        <i data-lucide="building-2" class="w-4 h-4"></i> Data Puskesmas
      </button>
      <button onclick="switchTab('pus')" data-tab="pus" class="nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900">
        <i data-lucide="users" class="w-4 h-4"></i> Analisis PUS
      </button>
      <button onclick="switchTab('metode')" data-tab="metode" class="nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900">
        <i data-lucide="bar-chart-3" class="w-4 h-4"></i> Metode KB
      </button>
    </nav>

    <div class="p-4 border-t border-slate-100">
      <button onclick="loadData()" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50">
        <i data-lucide="refresh-cw" class="w-4 h-4"></i> Muat Ulang Data
      </button>
    </div>
  </aside>

  <!-- Konten Utama -->
  <div class="flex-1 lg:pl-64 flex flex-col min-h-screen">
    <!-- Topbar -->
    <header class="sticky top-0 z-20 bg-[#F8FAFC]/90 backdrop-blur border-b border-slate-200/70 px-6 lg:px-8 py-4">
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 id="pageTitle" class="text-2xl font-bold tracking-tight text-slate-900">Analytics</h1>
          <p class="text-sm text-slate-500">Welcome back, Admin Puskesmas <span id="metaSync"></span></p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="relative">
            <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
            <input id="searchInput" type="text" placeholder="Search Puskesmas..." oninput="applyFilters()" class="pl-9 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-xl w-52 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2563EB]" />
          </div>

          <select id="puskesmasFilter" onchange="applyFilters()" class="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2563EB]">
            <option value="ALL">Semua Puskesmas</option>
          </select>

          <button onclick="switchTab('dashboard')" class="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 relative" title="Peringatan Operasional">
            <i data-lucide="bell" class="w-4 h-4"></i>
            <span id="alertCountBadge" class="hidden absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">0</span>
          </button>

          <div class="flex items-center gap-2.5 pl-2 border-l border-slate-200">
            <div class="w-9 h-9 rounded-full bg-blue-100 text-[#2563EB] flex items-center justify-center text-xs font-bold">AP</div>
          </div>
        </div>
      </div>
    </header>

    <main class="flex-1 px-6 lg:px-8 py-6">
      <div id="loadingBox" class="nexus-card p-12 text-center text-slate-500">
        Memuat data dari Google Sheets ("KB")...
      </div>

      <div id="errorBox" class="hidden nexus-card p-8 border border-rose-200 bg-rose-50 text-rose-800 mb-6">
        <div class="font-semibold mb-1">Gagal Memuat Data</div>
        <p id="errorText" class="text-sm"></p>
      </div>

      <!-- TAB: DASHBOARD -->
      <section id="tab-dashboard" class="hidden space-y-6">
        <!-- 3 Kartu Metrik Utama -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div class="nexus-card p-6">
            <div class="flex items-center justify-between mb-3">
              <span class="text-sm font-medium text-slate-500">Total Peserta KB Baru</span>
              <div class="w-9 h-9 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center">
                <i data-lucide="user-plus" class="w-4 h-4"></i>
              </div>
            </div>
            <div id="kpiKbBaru" class="text-3xl font-bold tracking-tight tabular-nums text-slate-900">0</div>
            <div id="kpiKbBaruSub" class="text-xs text-slate-500 mt-2">Rasio terhadap estimasi PUS: 0%</div>
          </div>

          <div class="nexus-card p-6">
            <div class="flex items-center justify-between mb-3">
              <span class="text-sm font-medium text-slate-500">KB Modern (mCPR)</span>
              <div class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <i data-lucide="shield-check" class="w-4 h-4"></i>
              </div>
            </div>
            <div id="kpiModern" class="text-3xl font-bold tracking-tight tabular-nums text-slate-900">0</div>
            <div id="kpiModernSub" class="text-xs text-slate-500 mt-2">Persentase terhadap total PUS: 0%</div>
          </div>

          <div class="nexus-card p-6">
            <div class="flex items-center justify-between mb-3">
              <span class="text-sm font-medium text-slate-500">Peserta KB MKJP</span>
              <div class="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <i data-lucide="activity" class="w-4 h-4"></i>
              </div>
            </div>
            <div id="kpiMkjp" class="text-3xl font-bold tracking-tight tabular-nums text-slate-900">0</div>
            <div id="kpiMkjpSub" class="text-xs text-slate-500 mt-2">Implan: 0 · IUD: 0</div>
          </div>
        </div>

        <!-- Grafik Tengah (2 Kolom) -->
        <div class="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <div class="nexus-card p-6">
            <h2 class="text-base font-semibold text-slate-900">Tren &amp; Perbandingan Layanan KB</h2>
            <p class="text-xs text-slate-500 mb-4">Peserta KB Baru (O) vs KB Pasca Persalinan / KBPP (AC)</p>
            <div class="h-72 relative"><canvas id="trendChart"></canvas></div>
          </div>

          <div class="nexus-card p-6">
            <h2 class="text-base font-semibold text-slate-900">Distribusi Metode KB Modern</h2>
            <p class="text-xs text-slate-500 mb-4">Rincian kolom Q – W (Kondom, PIL, Suntik, AKDR, Implan, MOW, MOP)</p>
            <div class="h-72 relative"><canvas id="methodChart"></canvas></div>
          </div>
        </div>

        <!-- Panel Bawah (2 Kolom) -->
        <div class="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <div class="nexus-card p-6">
            <h2 class="text-base font-semibold text-slate-900 mb-1">Peringatan Operasional / Insight KB</h2>
            <p class="text-xs text-slate-500 mb-4">Analisis otomatis PUS 4T, Drop Out, Unmet Need, dan Efek Samping</p>
            <div id="alertsList" class="space-y-3"></div>
          </div>

          <div class="nexus-card p-6">
            <h2 class="text-base font-semibold text-slate-900 mb-1">Capaian Program &amp; Alokasi</h2>
            <p class="text-xs text-slate-500 mb-4">Indikator cakupan program berdasarkan filter aktif</p>
            <div id="progressList" class="space-y-5"></div>
          </div>
        </div>
      </section>

      <!-- TAB: DATA PUSKESMAS -->
      <section id="tab-data" class="hidden">
        <div class="nexus-card overflow-hidden">
          <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 class="text-base font-semibold text-slate-900">Data Mentah Puskesmas</h2>
              <p class="text-xs text-slate-500">Menampilkan baris dari Sheet "KB" mulai baris ke-3</p>
            </div>
            <span id="tableCount" class="text-xs font-medium text-slate-500 tabular-nums">0 baris</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-sm text-left">
              <thead class="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th class="px-4 py-3">Kode</th>
                  <th class="px-4 py-3">Nama Puskesmas</th>
                  <th class="px-4 py-3 text-right">Skrining (F)</th>
                  <th class="px-4 py-3 text-right">PUS 4T (M/N)</th>
                  <th class="px-4 py-3 text-right">KB Baru (O)</th>
                  <th class="px-4 py-3 text-right">Modern (P)</th>
                  <th class="px-4 py-3 text-right">KBPP (AC)</th>
                  <th class="px-4 py-3 text-right">MKJP (AW)</th>
                  <th class="px-4 py-3 text-right">Drop Out (AB)</th>
                  <th class="px-4 py-3">Skrining (AU)</th>
                </tr>
              </thead>
              <tbody id="dataTableBody" class="divide-y divide-slate-100 tabular-nums"></tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- TAB: ANALISIS PUS -->
      <section id="tab-pus" class="hidden">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5" id="pusCards"></div>
      </section>

      <!-- TAB: METODE KB -->
      <section id="tab-metode" class="hidden">
        <div class="nexus-card p-6">
          <h2 class="text-base font-semibold text-slate-900 mb-4">Ringkasan MKJP, KBPP &amp; KBPK</h2>
          <div id="methodSummaryGrid" class="grid grid-cols-1 md:grid-cols-3 gap-4"></div>
        </div>
      </section>
    </main>
  </div>

  <script>
    var ALL_RECORDS = [];
    var trendChartInstance = null;
    var methodChartInstance = null;

    function fmt(n) {
      return new Intl.NumberFormat('id-ID').format(Math.round(n || 0));
    }
    function pct(num, den) {
      if (!den || den <= 0) return 0;
      return Math.round((num / den) * 1000) / 10;
    }

    function switchTab(tab) {
      var tabs = ['dashboard', 'data', 'pus', 'metode'];
      var titles = {
        dashboard: 'Analytics',
        data: 'Data Puskesmas',
        pus: 'Analisis PUS',
        metode: 'Metode KB'
      };
      tabs.forEach(function(t) {
        var el = document.getElementById('tab-' + t);
        if (el) el.classList.toggle('hidden', t !== tab);
      });
      document.getElementById('pageTitle').textContent = titles[tab] || 'Analytics';
      document.querySelectorAll('.nav-btn').forEach(function(btn) {
        var active = btn.getAttribute('data-tab') === tab;
        btn.className = active
          ? 'nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium bg-blue-50 text-[#2563EB]'
          : 'nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900';
      });
    }

    function loadData() {
      document.getElementById('loadingBox').classList.remove('hidden');
      document.getElementById('errorBox').classList.add('hidden');
      google.script.run
        .withSuccessHandler(function(res) {
          document.getElementById('loadingBox').classList.add('hidden');
          if (!res || !res.ok) {
            document.getElementById('errorBox').classList.remove('hidden');
            document.getElementById('errorText').textContent = (res && res.error) ? res.error : 'Respon kosong dari server.';
            return;
          }
          ALL_RECORDS = res.records || [];
          if (res.meta && res.meta.updatedAt) {
            document.getElementById('metaSync').textContent = '· Diperbarui ' + res.meta.updatedAt;
          }
          populateDropdown();
          switchTab('dashboard');
          applyFilters();
        })
        .withFailureHandler(function(err) {
          document.getElementById('loadingBox').classList.add('hidden');
          document.getElementById('errorBox').classList.remove('hidden');
          document.getElementById('errorText').textContent = err && err.message ? err.message : String(err);
        })
        .getDashboardData();
    }

    function populateDropdown() {
      var sel = document.getElementById('puskesmasFilter');
      var names = ALL_RECORDS.map(function(r) { return r.namaPuskesmas; }).sort();
      sel.innerHTML = '<option value="ALL">Semua Puskesmas</option>';
      names.forEach(function(n) {
        var opt = document.createElement('option');
        opt.value = n;
        opt.textContent = n;
        sel.appendChild(opt);
      });
    }

    function applyFilters() {
      var q = (document.getElementById('searchInput').value || '').toLowerCase().trim();
      var chosen = document.getElementById('puskesmasFilter').value;
      var filtered = ALL_RECORDS.filter(function(r) {
        var matchSel = chosen === 'ALL' || r.namaPuskesmas === chosen;
        var matchQ = !q || r.namaPuskesmas.toLowerCase().indexOf(q) !== -1 || r.kodePuskesmas.toLowerCase().indexOf(q) !== -1;
        return matchSel && matchQ;
      });
      renderAll(filtered);
    }

    function renderAll(rows) {
      var agg = {
        skriningKescatin: 0, skriningFasyankes: 0, skriningTotal: 0,
        tidakIngin: 0, tidakInginTanpaKB: 0, berencana: 0, risikoKes: 0, risikoKB: 0,
        hiv: 0, pus4T: 0, pus4TPakai: 0, kbBaru: 0, kbModern: 0,
        kondom: 0, pil: 0, suntik: 0, akdr: 0, implan: 0, mow: 0, mop: 0,
        mal: 0, komplikasi: 0, kegagalan: 0, efekSamping: 0, dropOut: 0,
        kbpp: 0, kbpk: 0, mkjp: 0, mkjpImplan: 0, mkjpIud: 0, skriningYa: 0
      };
      rows.forEach(function(r) {
        agg.skriningKescatin += r.skriningKescatin;
        agg.skriningFasyankes += r.skriningFasyankes;
        agg.skriningTotal += r.skriningTotal;
        agg.tidakIngin += r.tidakInginHamilTotal;
        agg.tidakInginTanpaKB += r.tidakInginHamilTanpaKB;
        agg.berencana += r.berencanaHamilTotal;
        agg.risikoKes += r.berencanaRisikoKesehatan;
        agg.risikoKB += r.berencanaRisikoPakaiKB;
        agg.hiv += r.pusLakiHIVSifilisHepB;
        agg.pus4T += r.pus4T;
        agg.pus4TPakai += r.pus4TPakaiKB;
        agg.kbBaru += r.kbBaru;
        agg.kbModern += r.kbModern;
        agg.kondom += r.modernDetail.kondom;
        agg.pil += r.modernDetail.pil;
        agg.suntik += r.modernDetail.suntik;
        agg.akdr += r.modernDetail.akdr;
        agg.implan += r.modernDetail.implan;
        agg.mow += r.modernDetail.mow;
        agg.mop += r.modernDetail.mop;
        agg.mal += r.mal;
        agg.komplikasi += r.komplikasiKB;
        agg.kegagalan += r.kegagalanKB;
        agg.efekSamping += r.efekSampingKB;
        agg.dropOut += r.dropOutKB;
        agg.kbpp += r.kbppTotal;
        agg.kbpk += r.kbpkTotal;
        agg.mkjp += r.mkjpTotal;
        agg.mkjpImplan += r.mkjpImplan;
        agg.mkjpIud += r.mkjpIud;
        if (String(r.statusSkriningLayakHamil).toLowerCase() === 'ya') agg.skriningYa++;
      });

      var totalPUS = (agg.skriningTotal + agg.tidakIngin + agg.berencana) || agg.kbModern;
      var pus4TBelum = Math.max(0, agg.pus4T - agg.pus4TPakai);

      // KPI Cards
      document.getElementById('kpiKbBaru').textContent = fmt(agg.kbBaru);
      document.getElementById('kpiKbBaruSub').textContent = 'Rasio terhadap estimasi PUS: ' + pct(agg.kbBaru, totalPUS) + '%';
      document.getElementById('kpiModern').textContent = fmt(agg.kbModern);
      document.getElementById('kpiModernSub').textContent = 'Persentase terhadap total PUS: ' + pct(agg.kbModern, totalPUS) + '%';
      document.getElementById('kpiMkjp').textContent = fmt(agg.mkjp);
      document.getElementById('kpiMkjpSub').textContent = 'Implan: ' + fmt(agg.mkjpImplan) + ' · IUD: ' + fmt(agg.mkjpIud);

      // Charts
      var lineLabels = rows.length === 1
        ? ['Skrining', 'KB Baru', 'KB Modern', 'KBPP', 'KBPK', 'MKJP']
        : rows.slice(0, 12).map(function(r) { return r.namaPuskesmas; });
      var dataA = rows.length === 1
        ? [rows[0].skriningTotal, rows[0].kbBaru, rows[0].kbModern, rows[0].kbppTotal, rows[0].kbpkTotal, rows[0].mkjpTotal]
        : rows.slice(0, 12).map(function(r) { return r.kbBaru; });
      var dataB = rows.length === 1
        ? [rows[0].skriningKescatin, rows[0].kbppTotal, rows[0].mkjpTotal, rows[0].kbppTotal, rows[0].kbpkTotal, rows[0].mkjpTotal]
        : rows.slice(0, 12).map(function(r) { return r.kbppTotal; });

      if (trendChartInstance) trendChartInstance.destroy();
      trendChartInstance = new Chart(document.getElementById('trendChart'), {
        type: 'line',
        data: {
          labels: lineLabels,
          datasets: [
            {
              label: 'Peserta KB Baru (O)',
              data: dataA,
              borderColor: '#2563EB',
              backgroundColor: 'rgba(37, 99, 235, 0.1)',
              fill: true,
              tension: 0.4,
              pointRadius: 3
            },
            {
              label: 'KB Pasca Persalinan (AC)',
              data: dataB,
              borderColor: '#10B981',
              backgroundColor: 'rgba(16, 185, 129, 0.08)',
              fill: true,
              tension: 0.4,
              pointRadius: 3
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom' } },
          scales: { y: { beginAtZero: true } }
        }
      });

      if (methodChartInstance) methodChartInstance.destroy();
      methodChartInstance = new Chart(document.getElementById('methodChart'), {
        type: 'bar',
        data: {
          labels: ['Kondom', 'PIL', 'Suntik', 'AKDR', 'Implan', 'MOW', 'MOP'],
          datasets: [{
            label: 'Peserta',
            data: [agg.kondom, agg.pil, agg.suntik, agg.akdr, agg.implan, agg.mow, agg.mop],
            backgroundColor: ['#64748B', '#F59E0B', '#2563EB', '#10B981', '#0EA5E9', '#6366F1', '#94A3B8'],
            borderRadius: 6
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { x: { beginAtZero: true } }
        }
      });

      // Operational Alerts
      var alerts = [];
      if (pus4TBelum > 0) alerts.push({ level: 'Kritis', cls: 'bg-rose-50 border-rose-200 text-rose-900', title: 'PUS 4T Belum Pakai KB', desc: fmt(pus4TBelum) + ' PUS 4T belum terlindungi kontrasepsi (Kolom M - N).' });
      if (agg.tidakInginTanpaKB > 0) alerts.push({ level: 'Perlu Perhatian', cls: 'bg-amber-50 border-amber-200 text-amber-900', title: 'PUS Tidak Ingin Hamil Tanpa KB', desc: fmt(agg.tidakInginTanpaKB) + ' PUS berisiko unmet need (Kolom H).' });
      if (agg.dropOut > 0) alerts.push({ level: 'Perlu Perhatian', cls: 'bg-orange-50 border-orange-200 text-orange-900', title: 'Drop Out KB Tercatat', desc: fmt(agg.dropOut) + ' kasus drop out (' + pct(agg.dropOut, agg.kbModern || agg.kbBaru) + '% dari KB modern).' });
      if ((agg.efekSamping + agg.komplikasi) > 0) alerts.push({ level: 'Pantau', cls: 'bg-slate-50 border-slate-200 text-slate-800', title: 'Efek Samping & Komplikasi', desc: fmt(agg.efekSamping) + ' efek samping · ' + fmt(agg.komplikasi) + ' komplikasi · ' + fmt(agg.kegagalan) + ' kegagalan.' });

      var badge = document.getElementById('alertCountBadge');
      badge.textContent = alerts.length;
      badge.classList.toggle('hidden', alerts.length === 0);

      document.getElementById('alertsList').innerHTML = alerts.length
        ? alerts.map(function(a) {
            return '<div class="rounded-xl border p-4 ' + a.cls + '"><div class="flex items-center justify-between gap-2"><strong class="text-sm">' + a.title + '</strong><span class="text-xs font-semibold">' + a.level + '</span></div><p class="text-xs mt-1 opacity-90">' + a.desc + '</p></div>';
          }).join('')
        : '<div class="rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 p-4 text-sm">Tidak ada peringatan operasional pada filter saat ini.</div>';

      // Progress Bars
      var bars = [
        { label: 'Cakupan Skrining Layak Hamil (F / Total)', val: pct(agg.skriningTotal, totalPUS), color: 'bg-[#2563EB]' },
        { label: 'KB Pasca Persalinan (AC / O)', val: pct(agg.kbpp, agg.kbBaru), color: 'bg-emerald-500' },
        { label: 'Proporsi MKJP terhadap KB Baru (AW / O)', val: pct(agg.mkjp, agg.kbBaru), color: 'bg-amber-500' },
        { label: 'Puskesmas Skrining = Ya (AU)', val: pct(agg.skriningYa, rows.length), color: 'bg-sky-500' }
      ];
      document.getElementById('progressList').innerHTML = bars.map(function(b) {
        var clamped = Math.min(100, Math.max(0, b.val));
        return '<div><div class="flex justify-between text-xs font-medium mb-1.5"><span class="text-slate-700">' + b.label + '</span><span class="tabular-nums font-semibold text-slate-900">' + b.val + '%</span></div><div class="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden"><div class="h-full rounded-full ' + b.color + '" style="width:' + clamped + '%"></div></div></div>';
      }).join('');

      // Raw Table
      document.getElementById('tableCount').textContent = rows.length + ' baris';
      document.getElementById('dataTableBody').innerHTML = rows.map(function(r) {
        return '<tr class="hover:bg-slate-50">' +
          '<td class="px-4 py-3 text-slate-500">' + r.kodePuskesmas + '</td>' +
          '<td class="px-4 py-3 font-medium text-slate-900">' + r.namaPuskesmas + '</td>' +
          '<td class="px-4 py-3 text-right">' + fmt(r.skriningTotal) + '</td>' +
          '<td class="px-4 py-3 text-right">' + fmt(r.pus4T) + ' / ' + fmt(r.pus4TPakaiKB) + '</td>' +
          '<td class="px-4 py-3 text-right font-semibold text-[#2563EB]">' + fmt(r.kbBaru) + '</td>' +
          '<td class="px-4 py-3 text-right">' + fmt(r.kbModern) + '</td>' +
          '<td class="px-4 py-3 text-right">' + fmt(r.kbppTotal) + '</td>' +
          '<td class="px-4 py-3 text-right">' + fmt(r.mkjpTotal) + '</td>' +
          '<td class="px-4 py-3 text-right">' + fmt(r.dropOutKB) + '</td>' +
          '<td class="px-4 py-3">' + r.statusSkriningLayakHamil + '</td>' +
        '</tr>';
      }).join('');

      // PUS Summary
      document.getElementById('pusCards').innerHTML = [
        { t: 'Skrining Total (F)', v: agg.skriningTotal },
        { t: 'Tidak Ingin Hamil (G)', v: agg.tidakIngin },
        { t: 'Berencana Hamil (I)', v: agg.berencana },
        { t: 'PUS Laki HIV/Sif/HepB (L)', v: agg.hiv }
      ].map(function(c) {
        return '<div class="nexus-card p-5"><div class="text-xs text-slate-500">' + c.t + '</div><div class="text-2xl font-bold mt-2 tabular-nums">' + fmt(c.v) + '</div></div>';
      }).join('');

      // Method Summary
      document.getElementById('methodSummaryGrid').innerHTML = [
        { t: 'Total MKJP (AW)', v: agg.mkjp },
        { t: 'Total KBPP (AC)', v: agg.kbpp },
        { t: 'Total KBPK (AL)', v: agg.kbpk }
      ].map(function(c) {
        return '<div class="rounded-xl border border-slate-100 bg-slate-50 p-4"><div class="text-xs text-slate-500">' + c.t + '</div><div class="text-2xl font-bold mt-1 tabular-nums">' + fmt(c.v) + '</div></div>';
      }).join('');
    }

    document.addEventListener('DOMContentLoaded', function() {
      lucide.createIcons();
      loadData();
    });
  </script>
</body>
</html>`;
}
