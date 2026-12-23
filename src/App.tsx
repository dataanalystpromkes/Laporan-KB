/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { HeartPulse } from 'lucide-react';
import {
  ActiveSheetConfig,
  AlertThresholds,
  DEFAULT_ALERT_THRESHOLDS,
  NavTab,
  PuskesmasKBRecord,
} from './types/kb';
import { clearAccessToken, googleSignIn, initAuth, logout } from './lib/firebaseAuth';
import {
  fetchKBSheetRows,
  fetchSpreadsheetMeta,
  listUserSpreadsheets,
  pickPreferredSheetName,
  UnauthorizedError,
} from './lib/sheetsApi';
import { aggregateRecords, generateOperationalAlerts } from './lib/analytics';
import { SignedOutScreen } from './components/SignedOutScreen';
import { SheetConnectorModal } from './components/SheetConnectorModal';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { DashboardView } from './components/DashboardView';
import { DataPuskesmasView } from './components/DataPuskesmasView';
import { AnalisisPusView } from './components/AnalisisPusView';
import { MetodeKbView } from './components/MetodeKbView';
import { LaporanGasView } from './components/LaporanGasView';
import { PengaturanView } from './components/PengaturanView';

const STORAGE_CONFIG_KEY = 'kb_nexus_active_sheet_v1';
const STORAGE_THRESHOLDS_KEY = 'kb_nexus_thresholds_v1';

function readStoredConfig(): ActiveSheetConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.spreadsheetId && parsed?.sheetName) return parsed;
    return null;
  } catch {
    return null;
  }
}

function readStoredThresholds(): AlertThresholds {
  try {
    const raw = localStorage.getItem(STORAGE_THRESHOLDS_KEY);
    if (!raw) return DEFAULT_ALERT_THRESHOLDS;
    return { ...DEFAULT_ALERT_THRESHOLDS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_ALERT_THRESHOLDS;
  }
}

export default function App() {
  // Auth state
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [connectorOpen, setConnectorOpen] = useState(false);

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPuskesmas, setSelectedPuskesmas] = useState('ALL');

  // Data state
  const [activeConfig, setActiveConfig] = useState<ActiveSheetConfig | null>(readStoredConfig);
  const [records, setRecords] = useState<PuskesmasKBRecord[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [thresholds, setThresholds] = useState<AlertThresholds>(readStoredThresholds);

  const handleUnauthorized = useCallback(() => {
    clearAccessToken();
    setAccessToken(null);
    setNeedsAuth(true);
    setConnectorOpen(false);
    setAuthNotice('Sesi Google Anda telah berakhir. Silakan masuk kembali untuk memuat data.');
  }, []);

  const loadSheetData = useCallback(
    async (
      token: string,
      spreadsheetId: string,
      spreadsheetTitle: string,
      sheetName: string
    ) => {
      setIsLoadingData(true);
      setDataError(null);
      try {
        const rows = await fetchKBSheetRows(token, spreadsheetId, sheetName);
        const nowLabel = new Date().toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        });
        const nextConfig: ActiveSheetConfig = {
          spreadsheetId,
          spreadsheetTitle,
          sheetName,
          lastSyncedAt: nowLabel,
        };
        setActiveConfig(nextConfig);
        setRecords(rows);
        setSelectedPuskesmas('ALL');
        localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(nextConfig));
      } catch (err) {
        if (err instanceof UnauthorizedError) {
          handleUnauthorized();
          return;
        }
        setDataError(err instanceof Error ? err.message : 'Gagal memuat data spreadsheet.');
      } finally {
        setIsLoadingData(false);
      }
    },
    [handleUnauthorized]
  );

  const bootstrapSpreadsheet = useCallback(
    async (token: string) => {
      const saved = readStoredConfig();
      if (saved) {
        await loadSheetData(token, saved.spreadsheetId, saved.spreadsheetTitle, saved.sheetName);
        return;
      }

      // Attempt automatic discovery of LAPORAN KB in user's Drive
      setIsLoadingData(true);
      setDataError(null);
      try {
        const candidates = await listUserSpreadsheets(token, '');
        const match = candidates.find((f) => f.name.toUpperCase().includes('LAPORAN KB'));
        if (match) {
          const meta = await fetchSpreadsheetMeta(token, match.id);
          const preferredTab = pickPreferredSheetName(meta.sheetNames);
          await loadSheetData(token, meta.spreadsheetId, meta.title, preferredTab);
        } else {
          setIsLoadingData(false);
          setConnectorOpen(true);
        }
      } catch (err) {
        setIsLoadingData(false);
        if (err instanceof UnauthorizedError) {
          handleUnauthorized();
          return;
        }
        setConnectorOpen(true);
      }
    },
    [handleUnauthorized, loadSheetData]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
      await bootstrapSpreadsheet(result.accessToken);
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup')
          ? 'Pop-up login ditutup atau diblokir. Izinkan pop-up lalu coba kembali.'
          : 'Proses masuk dengan Google dibatalkan atau gagal. Silakan coba lagi.';
      setAuthNotice(msg);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setRecords([]);
    setNeedsAuth(true);
    setConnectorOpen(false);
    setActiveTab('dashboard');
  };

  const handleSelectSheet = async (
    spreadsheetId: string,
    spreadsheetTitle: string,
    sheetName: string
  ) => {
    if (!accessToken) {
      handleUnauthorized();
      return;
    }
    setConnectorOpen(false);
    await loadSheetData(accessToken, spreadsheetId, spreadsheetTitle, sheetName);
  };

  const handleRefresh = async () => {
    if (!accessToken) {
      handleUnauthorized();
      return;
    }
    if (!activeConfig) {
      setConnectorOpen(true);
      return;
    }
    await loadSheetData(
      accessToken,
      activeConfig.spreadsheetId,
      activeConfig.spreadsheetTitle,
      activeConfig.sheetName
    );
  };

  const handleSaveThresholds = (next: AlertThresholds) => {
    setThresholds(next);
    localStorage.setItem(STORAGE_THRESHOLDS_KEY, JSON.stringify(next));
  };

  // Derived data & filtering
  const puskesmasNames = useMemo(
    () =>
      Array.from(new Set(records.map((r) => r.namaPuskesmas))).sort((a, b) =>
        a.localeCompare(b, 'id-ID')
      ),
    [records]
  );

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      const matchDropdown =
        selectedPuskesmas === 'ALL' || r.namaPuskesmas === selectedPuskesmas;
      const matchQuery =
        !q ||
        r.namaPuskesmas.toLowerCase().includes(q) ||
        r.kodePuskesmas.toLowerCase().includes(q);
      return matchDropdown && matchQuery;
    });
  }, [records, searchQuery, selectedPuskesmas]);

  const metrics = useMemo(() => aggregateRecords(filteredRecords), [filteredRecords]);

  const alerts = useMemo(
    () => generateOperationalAlerts(filteredRecords, metrics, thresholds),
    [filteredRecords, metrics, thresholds]
  );

  // Loading auth state
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3 text-slate-500">
        <div className="w-11 h-11 rounded-2xl bg-[#2563EB] flex items-center justify-center text-white animate-pulse">
          <HeartPulse className="w-6 h-6" />
        </div>
        <p className="text-sm font-medium">Memeriksa sesi Google...</p>
      </div>
    );
  }

  // Signed-out gate (no fake/mock data)
  if (needsAuth || !user || !accessToken) {
    return (
      <SignedOutScreen
        onSignIn={handleSignIn}
        isSigningIn={isSigningIn}
        notice={authNotice}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        sheetTitle={activeConfig?.spreadsheetTitle}
      />

      <div className="lg:pl-64 min-h-screen flex flex-col">
        <Topbar
          activeTab={activeTab}
          user={user}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          puskesmasNames={puskesmasNames}
          selectedPuskesmas={selectedPuskesmas}
          onSelectedPuskesmasChange={setSelectedPuskesmas}
          alerts={alerts}
          onRefresh={handleRefresh}
          isRefreshing={isLoadingData}
          onOpenConnector={() => setConnectorOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigateAlerts={() => setActiveTab('dashboard')}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              records={filteredRecords}
              allRecordsCount={records.length}
              metrics={metrics}
              alerts={alerts}
              isLoading={isLoadingData}
              error={dataError}
              activeConfig={activeConfig}
              onOpenConnector={() => setConnectorOpen(true)}
              onRetry={handleRefresh}
              onNavigateToData={() => setActiveTab('data')}
            />
          )}

          {activeTab === 'data' && (
            <DataPuskesmasView
              records={filteredRecords}
              sheetName={activeConfig?.sheetName}
            />
          )}

          {activeTab === 'pus' && (
            <AnalisisPusView records={filteredRecords} metrics={metrics} />
          )}

          {activeTab === 'metode' && <MetodeKbView metrics={metrics} />}

          {activeTab === 'laporan' && (
            <LaporanGasView
              records={filteredRecords}
              metrics={metrics}
              activeConfig={activeConfig}
            />
          )}

          {activeTab === 'pengaturan' && (
            <PengaturanView
              activeConfig={activeConfig}
              thresholds={thresholds}
              onSaveThresholds={handleSaveThresholds}
              onOpenConnector={() => setConnectorOpen(true)}
              onRefresh={handleRefresh}
              isRefreshing={isLoadingData}
            />
          )}
        </main>
      </div>

      <SheetConnectorModal
        accessToken={accessToken}
        isOpen={connectorOpen}
        canClose={Boolean(activeConfig && records.length > 0)}
        activeConfig={activeConfig}
        onClose={() => setConnectorOpen(false)}
        onSelectSheet={handleSelectSheet}
        onUnauthorized={handleUnauthorized}
      />
    </div>
  );
}
