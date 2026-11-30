import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CalendarClock,
  ChevronLeft,
  CloudSun,
  Crosshair,
  Home,
  LayoutDashboard,
  Leaf,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { DashboardView, LocationOption } from '../types';

const NAV_ITEMS: { id: DashboardView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'air-quality', label: 'Air Quality', icon: CloudSun },
  { id: 'ai-assistant', label: 'AI Assistant', icon: MessageSquare },
  { id: 'daily-planner', label: 'Daily Planner', icon: CalendarClock },
  { id: 'indoor-hacks', label: 'Indoor Air Hacks', icon: Home },
  { id: 'eco-alternatives', label: 'Eco Alternatives', icon: Leaf },
  { id: 'community-reports', label: 'Community Reports', icon: MapPin },
  { id: 'family-protection', label: 'Family Protection', icon: Shield },
  { id: 'profile', label: 'My Profile', icon: UserIcon },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const {
    activeView,
    setActiveView,
    setSurface,
    theme,
    toggleTheme,
    user,
    profile,
    isGuest,
    setAuthModalOpen,
    logout,
    aqiData,
    saveProfile,
    refreshAirQuality,
    requestGeolocation,
    geoLoading,
    alerts,
    unreadAlertsCount,
    markAllAlertsRead,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationOption[]>([]);
  const [searching, setSearching] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const alertsRef = useRef<HTMLDivElement>(null);

  // Close popovers on outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) {
        setAlertsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  // Debounced city search
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const resp = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
        if (resp.ok) {
          const data = await resp.json();
          setSearchResults(data.results || []);
        }
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectLocation = async (loc: LocationOption) => {
    setSearchOpen(false);
    setSearchQuery('');
    setSearchResults([]);
    await saveProfile({
      locationName: loc.name,
      lat: loc.lat,
      lng: loc.lng,
    });
    await refreshAirQuality(loc);
  };

  const activeLabel = NAV_ITEMS.find((n) => n.id === activeView)?.label || 'Overview';

  return (
    <div className="min-h-screen flex bg-[#FAFBF9] dark:bg-[#0D1110] text-[#111814] dark:text-[#ECF1EE]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[260px] lg:shrink-0 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111614] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800">
          <button
            type="button"
            onClick={() => setSurface('landing')}
            className="text-base font-bold tracking-tight font-display text-[#14532D] dark:text-emerald-400 whitespace-nowrap"
          >
            BreatheWise AI
          </button>
          <button
            type="button"
            onClick={() => setSurface('landing')}
            title="Back to Landing Page"
            className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            aria-label="Back to landing page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Dashboard navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#14532D] text-white dark:bg-emerald-600/20 dark:text-emerald-300'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 hover:text-[#111814] dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate text-[#111814] dark:text-white">
                {profile.name}
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                {isGuest ? 'Guest preview mode' : user?.email}
              </p>
            </div>
            {isGuest ? (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 rounded-md whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void logout()}
                title="Sign out"
                className="p-1.5 rounded-md text-neutral-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shrink-0"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-[#111614] h-full flex flex-col border-r border-neutral-200 dark:border-neutral-800 z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800">
              <span className="font-display font-bold text-[#14532D] dark:text-emerald-400">
                BreatheWise AI
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveView(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-[#14532D] text-white dark:bg-emerald-600/20 dark:text-emerald-300'
                        : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSurface('landing');
                }}
                className="text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:underline"
              >
                Return to Home
              </button>
              {isGuest ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthModalOpen(true);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-[#14532D] rounded-md"
                >
                  Sign In
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void logout();
                  }}
                  className="text-xs font-medium text-red-600 dark:text-red-400"
                >
                  Sign Out
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Contextual Workspace Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#111614]/90 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-semibold font-display truncate">{activeLabel}</p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                {aqiData?.locationName || profile.locationName}
              </p>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Location Switcher Popover */}
            <div className="relative" ref={searchRef}>
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#151B19] text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:border-neutral-300 dark:hover:border-neutral-600 transition-colors whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5 text-neutral-500" />
                <span className="hidden sm:inline max-w-[140px] truncate">
                  {aqiData?.locationName || profile.locationName}
                </span>
                <span className="sm:hidden">City</span>
              </button>

              {searchOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] shadow-lg p-3 space-y-2.5 z-40">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      autoFocus
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search any city (e.g., Delhi, Mumbai, London)..."
                      className="flex-1 px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                    <button
                      type="button"
                      disabled={geoLoading}
                      onClick={() => {
                        setSearchOpen(false);
                        void requestGeolocation();
                      }}
                      title="Use current GPS location"
                      className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-emerald-700 dark:text-emerald-400"
                      aria-label="Use current GPS location"
                    >
                      {geoLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Crosshair className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {searching && (
                    <p className="text-xs text-neutral-500 px-1 py-1">Searching cities...</p>
                  )}

                  {!searching && searchResults.length > 0 && (
                    <ul className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-56 overflow-y-auto">
                      {searchResults.map((r, i) => (
                        <li key={`${r.lat}-${r.lng}-${i}`}>
                          <button
                            type="button"
                            onClick={() => void handleSelectLocation(r)}
                            className="w-full text-left px-2.5 py-2 text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-md transition-colors"
                          >
                            <p className="font-medium text-[#111814] dark:text-white truncate">
                              {r.name}
                            </p>
                            <p className="text-[11px] font-tabular text-neutral-500">
                              {r.lat.toFixed(3)}, {r.lng.toFixed(3)}
                            </p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {!searching && searchQuery.trim().length < 2 && (
                    <div className="space-y-1">
                      <p className="text-[11px] text-neutral-500 px-1">Quick presets</p>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { name: 'New Delhi, India', lat: 28.6139, lng: 77.209 },
                          { name: 'Mumbai, India', lat: 19.076, lng: 72.8777 },
                          { name: 'Bengaluru, India', lat: 12.9716, lng: 77.5946 },
                          { name: 'London, United Kingdom', lat: 51.5072, lng: -0.1276 },
                        ].map((preset) => (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() => void handleSelectLocation(preset)}
                            className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                          >
                            {preset.name.split(',')[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Alerts Popover */}
            <div className="relative" ref={alertsRef}>
              <button
                type="button"
                onClick={() => {
                  setAlertsOpen((v) => !v);
                  if (!alertsOpen && unreadAlertsCount > 0) markAllAlertsRead();
                }}
                className="relative p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                aria-label="Open notifications"
              >
                <Bell className="w-4 h-4 text-neutral-700 dark:text-neutral-200" />
                {unreadAlertsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-tabular font-semibold flex items-center justify-center">
                    {unreadAlertsCount}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] shadow-lg overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                    <span className="text-xs font-semibold">Alerts & Updates</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAlertsOpen(false);
                        setActiveView('settings');
                      }}
                      className="text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      Preferences
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800">
                    {alerts.length === 0 ? (
                      <p className="p-4 text-xs text-neutral-500">
                        No alerts triggered right now. We avoid sending unnecessary or repetitive notifications.
                      </p>
                    ) : (
                      alerts.map((a) => (
                        <div key={a.id} className="p-3.5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={`text-xs font-semibold ${
                                a.severity === 'high'
                                  ? 'text-red-700 dark:text-red-400'
                                  : 'text-[#111814] dark:text-white'
                              }`}
                            >
                              {a.title}
                            </p>
                          </div>
                          <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                            {a.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-neutral-700" />
              )}
            </button>
          </div>
        </header>

        {/* Explicit Sample Demo Data Banner (ONLY shown when live Open-Meteo fails) */}
        {aqiData?.isDemo && (
          <div className="bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-800/70 px-4 sm:px-6 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Demo Mode Active:</strong> Live air quality API could not be reached. Readings shown below are clearly labeled sample data, not live measurements.
            </span>
            <button
              type="button"
              onClick={() => void refreshAirQuality()}
              className="font-semibold underline underline-offset-2 hover:opacity-80"
            >
              Retry Live API
            </button>
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
