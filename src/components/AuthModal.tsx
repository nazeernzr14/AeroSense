import React, { useEffect, useState } from 'react';
import { Check, Loader2, LogIn, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AgeGroup, FamilyGroup } from '../types';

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

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    user,
    authLoading,
    authError,
    signInWithGoogle,
    profile,
    saveProfile,
    onboardingRequired,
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

  if (!authModalOpen) return null;

  const toggleFamily = (group: FamilyGroup) => {
    setFamilyGroups((prev) =>
      prev.includes(group)
        ? prev.length > 1
          ? prev.filter((g) => g !== group)
          : prev
        : [...prev, group]
    );
  };

  const handleSaveOnboarding = async (e: React.FormEvent) => {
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
      setAuthModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] text-[#111814] dark:text-[#ECF1EE] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <h2 id="auth-modal-title" className="text-lg font-semibold font-display">
            {user ? 'Complete Your Air Profile' : 'Sign In to BreatheWise AI'}
          </h2>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!user ? (
          <div className="p-6 space-y-5">
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              Sign in with your Google account to save your household preferences, sync personalized AI daily plans, keep chat history, and submit verified community pollution reports.
            </p>

            {authError && (
              <div className="p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={authLoading}
              onClick={() => void signInWithGoogle()}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              Continue with Google
            </button>

            <div className="flex items-start gap-2.5 pt-2 border-t border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Your email and personal routine preferences are stored privately in your owner-only Firestore record and are never exposed on community reports.
              </span>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200 underline underline-offset-4"
              >
                Continue exploring in Guest Preview Mode
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveOnboarding} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            {onboardingRequired && (
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                Welcome to BreatheWise AI. Tell us a few routine details so Gemini can tailor your daily schedule and family guidance.
              </p>
            )}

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
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D1110] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Age Group
                </label>
                <select
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value as AgeGroup)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D1110] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {AGE_GROUPS.map((g) => (
                    <option key={g.value} value={g.value}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Primary City / Location
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D1110] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Daily Outdoor Activity (minutes)
                </label>
                <input
                  type="number"
                  min={0}
                  max={720}
                  value={outdoorMinutes}
                  onChange={(e) => setOutdoorMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-tabular rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D1110] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Lifestyle & Commute Preferences
              </label>
              <input
                type="text"
                maxLength={200}
                value={lifestyle}
                onChange={(e) => setLifestyle(e.target.value)}
                placeholder="e.g., College commuter, evening runner, remote worker"
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D1110] focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                Household Groups (Optional Family Preferences)
              </span>
              <div className="grid grid-cols-2 gap-2">
                {FAMILY_OPTIONS.map((opt) => {
                  const active = familyGroups.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleFamily(opt.value)}
                      className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-medium transition-colors text-left ${
                        active
                          ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                          : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:border-neutral-300'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {active && <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white"
              >
                Skip for now
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-60"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Preferences
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
