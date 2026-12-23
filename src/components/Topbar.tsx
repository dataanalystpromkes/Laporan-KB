import { useState, useRef, useEffect } from 'react';
import {
  Search,
  Bell,
  Menu,
  ChevronDown,
  RefreshCw,
  FileSpreadsheet,
  AlertTriangle,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { AlertItem, NavTab } from '../types/kb';

interface TopbarProps {
  activeTab: NavTab;
  user: User;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  puskesmasNames: string[];
  selectedPuskesmas: string;
  onSelectedPuskesmasChange: (name: string) => void;
  alerts: AlertItem[];
  onRefresh: () => void;
  isRefreshing: boolean;
  onOpenConnector: () => void;
  onOpenMobileMenu: () => void;
  onNavigateAlerts: () => void;
}

const PAGE_TITLES: Record<NavTab, string> = {
  dashboard: 'Analytics',
  data: 'Data Puskesmas',
  pus: 'Analisis PUS',
  metode: 'Metode KB',
  laporan: 'Laporan & Kode GAS',
  pengaturan: 'Pengaturan',
};

export function Topbar({
  activeTab,
  user,
  searchQuery,
  onSearchChange,
  puskesmasNames,
  selectedPuskesmas,
  onSelectedPuskesmasChange,
  alerts,
  onRefresh,
  isRefreshing,
  onOpenConnector,
  onOpenMobileMenu,
  onNavigateAlerts,
}: TopbarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const displayName = user.displayName || 'Admin Puskesmas';
  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <header className="sticky top-0 z-20 bg-[#F8FAFC]/95 backdrop-blur border-b border-slate-200/70 px-4 sm:px-6 lg:px-8 py-3.5 no-print">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        {/* Left: Mobile Menu + Title & Greeting */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 leading-tight truncate">
                {PAGE_TITLES[activeTab]}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 truncate">
                Welcome back, {displayName}
              </p>
            </div>
          </div>

          {/* Mobile right icons */}
          <div className="flex xl:hidden items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900"
              title="Muat ulang dari Google Sheets"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <div className="w-9 h-9 rounded-full bg-blue-100 text-[#2563EB] flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
          </div>
        </div>

        {/* Right: Search, Puskesmas Filter, Sheet Picker, Notifications, Profile */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 sm:flex-initial min-w-[180px] sm:w-52">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search Puskesmas..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2563EB]"
            />
          </div>

          {/* Puskesmas Dropdown Filter */}
          <div className="relative flex-1 sm:flex-initial min-w-[170px]">
            <select
              value={selectedPuskesmas}
              onChange={(e) => onSelectedPuskesmasChange(e.target.value)}
              aria-label="Filter Puskesmas"
              className="w-full appearance-none pl-3.5 pr-9 py-2 text-sm font-medium bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#2563EB]"
            >
              <option value="ALL">Semua Puskesmas</option>
              {puskesmasNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Desktop Action Controls */}
          <div className="hidden xl:flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenConnector}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 whitespace-nowrap shrink-0"
              title="Ganti Google Sheets"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              Ganti Sheet
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              title="Sinkronkan ulang dari Google Sheets"
              aria-label="Sinkronkan ulang dari Google Sheets"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>

            {/* Notifications Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                title="Peringatan Operasional"
                aria-label="Peringatan Operasional"
              >
                <Bell className="w-4 h-4" />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {alerts.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">
                      Peringatan Operasional
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {alerts.length} temuan
                    </span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {alerts.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500 text-center">
                        Tidak ada peringatan operasional saat ini.
                      </div>
                    ) : (
                      alerts.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onNavigateAlerts();
                          }}
                          className="w-full p-3.5 text-left hover:bg-slate-50 transition-colors flex items-start gap-2.5"
                        >
                          <AlertTriangle
                            className={`w-4 h-4 mt-0.5 shrink-0 ${
                              a.severity === 'critical'
                                ? 'text-rose-600'
                                : a.severity === 'warning'
                                  ? 'text-amber-600'
                                  : 'text-slate-500'
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900">{a.title}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                              {a.severityLabel} · {a.valueLabel}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="flex items-center gap-2.5 pl-2 ml-1 border-l border-slate-200">
              <div className="w-9 h-9 rounded-full bg-blue-100 text-[#2563EB] flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <div className="hidden 2xl:block leading-tight max-w-[140px]">
                <div className="text-xs font-semibold text-slate-900 truncate">{displayName}</div>
                <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
