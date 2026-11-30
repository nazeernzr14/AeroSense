import { AlertCircle, Check, Shield } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { FamilyGroup } from '../../types';
import { getAqiCategory, getDisplayAqi } from '../../utils/aqi';

interface GroupGuide {
  id: FamilyGroup;
  title: string;
  subtitle: string;
  whySensitive: string;
  lowAqi: string[];
  moderateAqi: string[];
  highAqi: string[];
}

const FAMILY_GUIDES: GroupGuide[] = [
  {
    id: 'children',
    title: 'Children',
    subtitle: 'Growing lungs & higher breathing rate per body weight',
    whySensitive:
      'Children breathe more rapidly than adults during active play and spend more time outdoors, inhaling a larger relative dose of fine PM2.5 particles.',
    lowAqi: [
      'Normal outdoor play and school sports are favorable.',
      'Choose parks set back from high-traffic main roads whenever available.',
    ],
    moderateAqi: [
      'Shorten prolonged vigorous outdoor play during peak traffic hours.',
      'Prefer mid-afternoon play windows if morning winter haze is lingering.',
    ],
    highAqi: [
      'Shift physical education and after-school play indoors with windows closed.',
      'Use child-sized, properly fitted N95/KF94 masks during unavoidable school commutes (never use loose adult masks that leak).',
      'Run bedroom HEPA filtration overnight so lungs recover in clean air during sleep.',
    ],
  },
  {
    id: 'adults',
    title: 'Adults',
    subtitle: 'Commuters, students, and active outdoor exercisers',
    whySensitive:
      'Brisk running or cycling increases minute ventilation several-fold, drawing fine particles deeper into lower airways when outdoor AQI spikes.',
    lowAqi: [
      'Great conditions for outdoor running, cycling, and brisk walking.',
      'Cross-ventilate home workspaces for 15–20 minutes.',
    ],
    moderateAqi: [
      'Avoid running directly alongside arterial highways during rush hour.',
      'Switch to metro or enclosed transit if commuting through dense traffic corridors.',
    ],
    highAqi: [
      'Move aerobic workouts indoors (strength training, yoga, indoor cycling).',
      'Wear a snug N95/FFP2 respirator during outdoor walks or two-wheeler rides.',
      'Keep car cabin vents on recirculate mode while driving through heavy traffic.',
    ],
  },
  {
    id: 'older_adults',
    title: 'Older Adults',
    subtitle: 'Seniors (65+) navigating morning walks and household routines',
    whySensitive:
      'Particulate pollution places added strain on cardiovascular and respiratory systems, especially during cold winter morning inversions.',
    lowAqi: [
      'Morning and evening walks are favorable; maintain normal hydration.',
      'Enjoy sunlit outdoor time during clean-air windows.',
    ],
    moderateAqi: [
      'Delay early-morning walks until late morning or early afternoon when smog lifts.',
      'Take shorter, lower-exertion strolls in quieter neighborhood lanes.',
    ],
    highAqi: [
      'Replace outdoor dawn walks with indoor hallway walking or gentle chair/mobility exercises.',
      'Keep living room and bedroom windows sealed and prioritize one filtered clean-air room.',
      'Monitor for unusual shortness of breath or fatigue and consult a physician promptly if symptoms arise.',
    ],
  },
  {
    id: 'sensitive',
    title: 'People More Sensitive to Air Pollution',
    subtitle: 'Individuals with heightened sensitivity to smoke, dust, or haze',
    whySensitive:
      'Lower thresholds of PM2.5, NO₂, or ground-level ozone can trigger earlier airway irritation or discomfort compared to the general population.',
    lowAqi: [
      'Favorable conditions for daily routines; keep checking daily forecasts for sudden weather shifts.',
      'Maintain clean indoor dust control (wet mopping, exhaust fan while cooking).',
    ],
    moderateAqi: [
      'Limit strenuous outdoor exertion and avoid smoke/dust hotspots shown on the Community Map.',
      'Keep prescribed relief items and a well-fitted N95/KF94 mask accessible when commuting.',
    ],
    highAqi: [
      'Minimize outdoor exposure; reschedule non-essential outdoor errands to cleaner forecast hours.',
      'Avoid all indoor smoke triggers (incense, frying without exhaust, aerosol sprays).',
      'Follow your healthcare provider’s personalized action plan whenever air quality degrades.',
    ],
  },
];

export function FamilyProtectionView() {
  const { profile, saveProfile, aqiData, aqiScale } = useApp();

  const liveAqi = aqiData ? getDisplayAqi(aqiData.current, aqiScale) : 100;
  const cat = getAqiCategory(liveAqi, aqiScale);
  const tier: 'low' | 'moderate' | 'high' =
    aqiScale === 'india'
      ? liveAqi <= 100
        ? 'low'
        : liveAqi <= 200
        ? 'moderate'
        : 'high'
      : liveAqi <= 50
      ? 'low'
      : liveAqi <= 125
      ? 'moderate'
      : 'high';

  const toggleGroup = (id: FamilyGroup) => {
    const exists = profile.familyGroups.includes(id);
    const next = exists
      ? profile.familyGroups.length > 1
        ? profile.familyGroups.filter((g) => g !== id)
        : profile.familyGroups
      : [...profile.familyGroups, id];
    void saveProfile({ familyGroups: next });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display tracking-tight">
          Family Protection Guidance
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
          Select the groups in your household to view exposure guidance automatically adapted to live air quality in {aqiData?.locationName || profile.locationName}.
        </p>
      </div>

      {/* Prominent Non-Medical Disclaimer */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-4 flex items-start gap-3 text-xs text-neutral-600 dark:text-neutral-300">
        <AlertCircle className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[#111814] dark:text-white">General Safety Guidance Only:</strong>{' '}
          BreatheWise AI offers environmental exposure precautions based on public air quality thresholds. It does not diagnose medical conditions or replace advice from a qualified healthcare professional.
        </p>
      </div>

      {/* Household Group Selector */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold font-display">Select Your Household Groups</h2>
          <span className="text-xs font-tabular text-neutral-500">
            Active live condition: AQI {liveAqi} ({cat.label})
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {FAMILY_GUIDES.map((g) => {
            const active = profile.familyGroups.includes(g.id);
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => toggleGroup(g.id)}
                className={`p-3.5 rounded-lg border text-left transition-colors flex items-start justify-between gap-2 ${
                  active
                    ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40'
                    : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-300'
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-[#111814] dark:text-white">
                    {g.title}
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    {g.subtitle}
                  </p>
                </div>
                <span
                  className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                    active
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-neutral-300 dark:border-neutral-600'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tailored Live Recommendations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {FAMILY_GUIDES.filter((g) => profile.familyGroups.includes(g.id)).map((group) => {
          const actions =
            tier === 'low'
              ? group.lowAqi
              : tier === 'moderate'
              ? group.moderateAqi
              : group.highAqi;

          return (
            <div
              key={group.id}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold font-display">{group.title}</h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">{group.subtitle}</p>
                </div>
                <Shield className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              </div>

              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                <strong className="text-[#111814] dark:text-white">Why it matters:</strong>{' '}
                {group.whySensitive}
              </p>

              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
                <p className={`text-xs font-semibold ${cat.textClass}`}>
                  Recommended steps right now ({cat.label} · AQI {liveAqi})
                </p>
                <ul className="space-y-2 text-xs text-neutral-700 dark:text-neutral-200 list-disc pl-4 leading-relaxed">
                  {actions.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
