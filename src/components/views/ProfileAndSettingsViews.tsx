import React, { useEffect, useState } from 'react';
import { Check, Loader2, LogIn, LogOut, Moon, Save, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AgeGroup, FamilyGroup } from '../../types';

const AGE_GROUPS: { value: AgeGroup; label: string }[] = [
  { value: 'under_18', label: 'Under 18' },
  { value: '18_34', label: '18 – 34' },
  { value: '35_54', label: '35 – 54' },
  { value: '55_64', label: '55 – 64' },
  { value: '65_plus', label: '65 and older' },
];

const FAMILY_GROUPS: { value: FamilyGroup; label: string }[] = [
  { value: 'children', label: 'Children' },
  { value: 'adults', label: 'Adults' },
  { value: 'older_adults', label: 'Older adults' },
  { value: 'sensitive', label: 'Sensitive individuals' },
];

export function ProfileView() {
  const { user, isGuest, profile, saveProfile, setAuthModalOpen } = useApp();

  const [name, setName] = useState(profile.name);
  const [locationName, setLocationName] = useState(profile.locationName);
  const [ageGroup, setAgeGroup] = useState<AgeGroup>(profile.ageGroup);
  const [lifestyle, setLifestyle] = useState(profile.lifestyle);
  const [outdoorMinutes, setOutdoorMinutes] = useState(profile.outdoorActivityMinutes);
  const [familyGroups, setFamilyGroups] = useState<FamilyGroup[]>(profile.familyGroups);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(profile.name);
    setLocationName(profile.locationName);
    setAgeGroup(profile.ageGroup);
    setLifestyle(profile.lifestyle);
    setOutdoorMinutes(profile.outdoorActivityMinutes);
    setFamilyGroups(profile.familyGroups);
  }, [profile]);

  const toggleFamily = (g: FamilyGroup) => {
    setFamilyGroups((prev) =>
      prev.includes(g)
        ? prev.length > 1
          ? prev.filter((item) => item !== g)
          : prev
        : [...prev, g]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProfile({
        name,
        locationName,
        ageGroup,
        lifestyle,
        outdoorActivityMinutes: outdoorMinutes,
        familyGroups,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight">My Profile</h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
            Personalize your routine, location, and household profile so AI plans and alerts stay relevant.
          </p>
        </div>

        {isGuest && (
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 rounded-lg"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In with Google to Sync
          </button>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Email (Private)
            </label>
            <input
              type="email"
              readOnly
              value={user?.email || 'Guest session (not signed in)'}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-[#0D1110]/70 text-neutral-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Age Group
            </label>
            <select
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value as AgeGroup)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
            >
              {AGE_GROUPS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-1">
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Primary City
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
            />
          </div>

          <div className="sm:col-span-1">
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Daily Outdoor Activity (min)
            </label>
            <input
              type="number"
              min={0}
              max={720}
              value={outdoorMinutes}
              onChange={(e) => setOutdoorMinutes(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-tabular rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
            Lifestyle Preferences
          </label>
          <input
            type="text"
            maxLength={200}
            value={lifestyle}
            onChange={(e) => setLifestyle(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
            Family Preferences
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {FAMILY_GROUPS.map((fg) => {
              const active = familyGroups.includes(fg.value);
              return (
                <button
                  key={fg.value}
                  type="button"
                  onClick={() => toggleFamily(fg.value)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                    active
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                      : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <span className="truncate">{fg.label}</span>
                  {active && <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
}

export function SettingsView() {
  const {
    theme,
    setThemeMode,
    aqiScale,
    setAqiScale,
    profile,
    saveProfile,
    isGuest,
    user,
    setAuthModalOpen,
    logout,
    aqiData,
  } = useApp();

  const [threshold, setThreshold] = useState(profile.notifications.severeAqiThreshold);
  const [dailyUpdates, setDailyUpdates] = useState(profile.notifications.dailyUpdates);
  const [plannerReminders, setPlannerReminders] = useState(
    profile.notifications.plannerReminders
  );
  const [communityUpdates, setCommunityUpdates] = useState(
    profile.notifications.communityUpdates
  );
  const [saving, setSaving] = useState(false);

  const handleSaveNotifs = async () => {
    setSaving(true);
    try {
      await saveProfile({
        notifications: {
          severeAqiThreshold: threshold,
          dailyUpdates,
          plannerReminders,
          communityUpdates,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display tracking-tight">Settings</h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
          Configure appearance, air quality reporting scale, and non-repetitive alert preferences.
        </p>
      </div>

      {/* Appearance & AQI Scale */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 space-y-5">
        <h2 className="text-base font-semibold font-display">Display & Units</h2>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium">Color Theme</p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Switch between crisp daylight mode and deep charcoal dark mode
            </p>
          </div>
          <div className="flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setThemeMode('light')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${
                theme === 'light'
                  ? 'bg-white dark:bg-[#151B19] text-[#111814] shadow-sm'
                  : 'text-neutral-500'
              }`}
            >
              <Sun className="w-3.5 h-3.5" /> Light
            </button>
            <button
              type="button"
              onClick={() => setThemeMode('dark')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${
                theme === 'dark'
                  ? 'bg-[#151B19] text-white shadow-sm'
                  : 'text-neutral-500'
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> Dark
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
          <div>
            <p className="text-sm font-medium">Air Quality Index Standard</p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Choose US EPA AQI (0–500) or India CPCB National AQI (0–500)
            </p>
          </div>
          <div className="flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setAqiScale('us')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                aqiScale === 'us'
                  ? 'bg-white dark:bg-[#151B19] text-[#111814] dark:text-white shadow-sm'
                  : 'text-neutral-500'
              }`}
            >
              US EPA AQI
            </button>
            <button
              type="button"
              onClick={() => setAqiScale('india')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                aqiScale === 'india'
                  ? 'bg-white dark:bg-[#151B19] text-[#111814] dark:text-white shadow-sm'
                  : 'text-neutral-500'
              }`}
            >
              India NAQI
            </button>
          </div>
        </div>
      </div>

      {/* Notifications & Alerts Preferences */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold font-display">Notifications & Alerts</h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Alerts are deduplicated so you never receive repetitive notifications for the same condition.
          </p>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="font-medium">Severe AQI Alert Threshold</span>
            <span className="font-tabular font-semibold">AQI ≥ {threshold}</span>
          </div>
          <input
            type="range"
            min={50}
            max={350}
            step={10}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-full accent-emerald-700"
          />
        </div>

        <div className="space-y-3">
          {[
            {
              label: 'Daily Air Quality Updates',
              desc: 'Single daily digest summarizing local AQI and weather conditions',
              checked: dailyUpdates,
              onChange: setDailyUpdates,
            },
            {
              label: 'Daily Planner Reminders',
              desc: 'Confirmation notice when a new time-specific schedule is generated',
              checked: plannerReminders,
              onChange: setPlannerReminders,
            },
            {
              label: 'Community Pollution Updates',
              desc: 'Notify when new verified pollution reports are submitted nearby',
              checked: communityUpdates,
              onChange: setCommunityUpdates,
            },
          ].map((item) => (
            <label
              key={item.label}
              className="flex items-start justify-between gap-4 cursor-pointer py-1"
            >
              <div>
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(e) => item.onChange(e.target.checked)}
                className="mt-1 w-4 h-4 accent-emerald-700 rounded"
              />
            </label>
          ))}
        </div>

        <div className="flex justify-end pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveNotifs()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 rounded-lg disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Alert Preferences
          </button>
        </div>
      </div>

      {/* Account & Data Provenance */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 space-y-4">
        <h2 className="text-base font-semibold font-display">Account & Data Sources</h2>
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <p className="text-sm font-medium">
              {isGuest ? 'Guest Preview Session' : `Signed in as ${user?.email}`}
            </p>
            <p className="text-neutral-500 dark:text-neutral-400">
              Active Air Data Source: {aqiData?.source || 'Open-Meteo Air Quality & Weather API'}
            </p>
          </div>
          {isGuest ? (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] dark:bg-emerald-600 rounded-lg"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In with Google
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
