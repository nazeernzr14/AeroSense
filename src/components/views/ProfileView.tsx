import React, { useEffect, useState } from 'react';
import { Check, Crosshair, Loader2, LogIn, Save } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AgeGroup, FamilyGroup } from '../../types';

const AGE_GROUPS: { value: AgeGroup; label: string }[] = [
  { value: 'under_18', label: 'Under 18' },
  { value: '18_34', label: '18 – 34' },
  { value: '35_54', label: '35 – 54' },
  { value: '55_64', label: '55 – 64' },
  { value: '65_plus', label: '65 and older' },
];

const FAMILY_OPTIONS: { value: FamilyGroup; label: string }[] = [
  { value: 'children', label: 'Children' },
  { value: 'adults', label: 'Adults' },
  { value: 'older_adults', label: 'Older adults' },
  { value: 'sensitive', label: 'Pollution-sensitive individuals' },
];

export function ProfileView() {
  const {
    user,
    isGuest,
    profile,
    saveProfile,
    setAuthModalOpen,
    requestGeolocation,
    geoLoading,
  } = useApp();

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

  const toggleFamily = (group: FamilyGroup) => {
    setFamilyGroups((prev) =>
      prev.includes(group)
        ? prev.length > 1
          ? prev.filter((g) => g !== group)
          : prev
        : [...prev, group]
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
            Manage the routine, location, and household details used by BreatheWise AI to tailor your daily plans and alerts.
          </p>
        </div>

        {isGuest && (
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 rounded-lg whitespace-nowrap"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In to Sync Across Devices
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
              Account Email (Private)
            </label>
            <input
              type="email"
              disabled
              value={user?.email || 'Guest Preview Session'}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-neutral-500 cursor-not-allowed"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Primary City / Location
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                required
                maxLength={120}
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
              />
              <button
                type="button"
                disabled={geoLoading}
                onClick={() => void requestGeolocation()}
                className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                title="Detect GPS location"
              >
                {geoLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Crosshair className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Age Group
            </label>
            <select
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value as AgeGroup)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
            >
              {AGE_GROUPS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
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
          <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
            Household & Family Groups
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            {FAMILY_OPTIONS.map((opt) => {
              const active = familyGroups.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleFamily(opt.value)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors text-left ${
                    active
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                      : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <span>{opt.label}</span>
                  {active && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-4">
          <p className="text-xs text-neutral-500">
            {isGuest
              ? 'Stored locally in your browser during Guest Preview Mode.'
              : 'Synced privately to your Firestore user record.'}
          </p>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 rounded-lg disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
}
