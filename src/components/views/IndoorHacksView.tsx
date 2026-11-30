import React, { useState } from 'react';
import { Home, Info, Loader2, RefreshCw, ShieldAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { IndoorBudgetTier, IndoorHackSuggestion } from '../../types';
import { getAqiCategory, getDisplayAqi } from '../../utils/aqi';

const BUDGET_TABS: { id: IndoorBudgetTier; label: string }[] = [
  { id: 'free', label: 'Free solutions' },
  { id: 'under_500', label: 'Under ₹500' },
  { id: '500_2000', label: '₹500–₹2,000' },
  { id: 'above_2000', label: 'Above ₹2,000' },
];

const CURATED_HACKS: Record<IndoorBudgetTier, IndoorHackSuggestion[]> = {
  free: [
    {
      title: 'Time Cross-Ventilation to Low-AQI Windows',
      budgetTier: 'free',
      estimatedCostInr: '₹0',
      actionSteps:
        'Keep exterior windows tightly closed during early morning and late night winter inversions. Open opposite-facing windows for 15–20 minutes during mid-afternoon hours ONLY when outdoor AQI drops to Moderate or better.',
      expectedBenefit:
        'Prevents peak outdoor PM2.5 plumes from infiltrating sleeping spaces while refreshing indoor CO₂ when outdoor air clears.',
      limitations:
        'During multi-day severe smog episodes when outdoor AQI never drops below 200, natural ventilation alone brings polluted air inside and must be minimized.',
      ventilationRelevance: 'Core ventilation strategy',
    },
    {
      title: 'Wet-Mopping Instead of Dry Sweeping',
      budgetTier: 'free',
      estimatedCostInr: '₹0',
      actionSteps:
        'Replace dry brooms and feather dusters with a damp microfiber cloth or wet mop once daily, especially near entryways and window sills.',
      expectedBenefit:
        'Captures settled PM10 and coarse road dust rather than re-suspending particles back into breathing height.',
      limitations:
        'Removes settled coarse dust but does not capture suspended fine PM2.5 aerosol already floating in room air.',
      ventilationRelevance: 'Dust resuspension control',
    },
    {
      title: 'Eliminate Indoor Combustion & Use Kitchen Exhaust',
      budgetTier: 'free',
      estimatedCostInr: '₹0',
      actionSteps:
        'Run your existing kitchen exhaust fan or crack only the kitchen window while cooking high-heat tadka or frying, keep lids on pans, and avoid incense sticks, scented candles, or indoor mosquito coils on high-AQI days.',
      expectedBenefit:
        'Cooking smoke and incense can briefly push indoor PM2.5 above 300 µg/m³—cutting indoor combustion delivers immediate particulate reduction.',
      limitations:
        'Requires consistent household habit change; kitchen exhaust fans need periodic grease-filter cleaning to stay effective.',
      ventilationRelevance: 'Indoor source prevention',
    },
  ],
  under_500: [
    {
      title: 'Silicone Door Sweeps & Foam Window Weatherstripping',
      budgetTier: 'under_500',
      estimatedCostInr: '₹250 – ₹450',
      actionSteps:
        'Apply self-adhesive EPDM foam tape around loose sliding window frames and attach a bottom silicone draft stopper on the main front door.',
      expectedBenefit:
        'Cuts unfiltered smog infiltration through millimeter-wide door and window gaps during dusty winds and winter haze.',
      limitations:
        'Sealing drafts reduces passive airflow, so indoor CO₂ can build up in tightly shut rooms—pair with brief midday airing or filtered air circulation.',
      ventilationRelevance: 'Envelope infiltration reduction',
    },
    {
      title: 'Washable Heavy Entryway Doormat & Shoe-Free Zone',
      budgetTier: 'under_500',
      estimatedCostInr: '₹300 – ₹480',
      actionSteps:
        'Place a coarse scraper mat outside and a washable cotton mat inside the main entrance, adopting a strict shoes-off policy indoors.',
      expectedBenefit:
        'Stops tracked-in road soot, tire dust, and construction grit from accumulating in bedroom floors and carpets.',
      limitations:
        'Addresses tracked particulate matter only; does not filter airborne smoke entering through vents.',
      ventilationRelevance: 'Dust entry prevention',
    },
  ],
  '500_2000': [
    {
      title: 'DIY Box-Fan + MERV-13 / HEPA Filter Setup (Corsi-Rosenthal Style)',
      budgetTier: '500_2000',
      estimatedCostInr: '₹1,200 – ₹1,900 (filter + tape on existing fan)',
      actionSteps:
        'Seal a genuine pleated HEPA or MERV-13 replacement filter flush onto the intake side of a standard table or exhaust fan using wide duct tape, leaving zero air bypass gaps.',
      expectedBenefit:
        'Provides high clean-air delivery rate (CADR) for a single bedroom at a fraction of commercial purifier pricing.',
      limitations:
        'Louder than branded purifiers, lacks automated PM2.5 sensors, and filters require replacement every 3–6 months depending on smog load.',
      ventilationRelevance: 'Affordable mechanical PM2.5 filtration',
    },
    {
      title: 'Dedicated Kitchen Exhaust Fan Upgrade or Mesh Pre-Filter',
      budgetTier: '500_2000',
      estimatedCostInr: '₹1,100 – ₹1,800',
      actionSteps:
        'Install a dedicated high-CFM kitchen exhaust fan venting directly outdoors and add washable fine-mesh screens on balcony vents.',
      expectedBenefit:
        'Vents cooking PM2.5 and NO₂ directly outside before it spreads into bedrooms and living areas.',
      limitations:
        'Must be turned off immediately after cooking during severe outdoor smog so outdoor haze does not back-draft into the kitchen.',
      ventilationRelevance: 'Targeted cooking smoke capture',
    },
  ],
  above_2000: [
    {
      title: 'True HEPA (H13) Air Purifier Sized to Room CADR',
      budgetTier: 'above_2000',
      estimatedCostInr: '₹6,500 – ₹18,000',
      actionSteps:
        'Place a True HEPA H13 purifier (avoid ionizers/ozone generators) in the primary bedroom with doors closed, choosing a CADR suited to room area (e.g., ≥250 m³/h for 250–300 sq ft).',
      expectedBenefit:
        'Captures ≥99.95% of fine PM2.5 particles passing through the filter, creating a reliable clean-air recovery zone during sleep.',
      limitations:
        'Only effective inside closed rooms; requires recurring ₹1,500–₹3,500 replacement filters every 6–12 months and does not remove indoor CO₂.',
      ventilationRelevance: 'High-efficiency particulate filtration',
    },
    {
      title: 'Portable Laser PM2.5 + CO₂ Indoor Monitor',
      budgetTier: 'above_2000',
      estimatedCostInr: '₹3,000 – ₹6,500',
      actionSteps:
        'Place a laser-scattering PM2.5 and CO₂ monitor in your living area to verify when purifier fan speed needs boosting or when CO₂ rises above 1,000 ppm.',
      expectedBenefit:
        'Eliminates guesswork by showing the exact impact of cooking, sealing windows, and running filtration in real time.',
      limitations:
        'Measures air quality rather than cleaning it directly; consumer sensors should be treated as trend guides rather than regulatory instruments.',
      ventilationRelevance: 'Evidence-based room monitoring',
    },
  ],
};

export function IndoorHacksView() {
  const { aqiData, aqiScale, profile } = useApp();
  const [budgetTier, setBudgetTier] = useState<IndoorBudgetTier>('free');
  const [cookingType, setCookingType] = useState('Gas stove with exhaust fan');
  const [dustLevel, setDustLevel] = useState('Moderate urban road dust near windows');
  const [homeType, setHomeType] = useState('2-bedroom urban apartment');
  const [notes, setNotes] = useState('');

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiVerdict, setAiVerdict] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<IndoorHackSuggestion[] | null>(null);

  const currentAqi = aqiData ? getDisplayAqi(aqiData.current, aqiScale) : null;
  const cat = currentAqi !== null ? getAqiCategory(currentAqi, aqiScale) : null;
  const outdoorSafeToVentilate =
    currentAqi !== null && (aqiScale === 'india' ? currentAqi <= 100 : currentAqi <= 85);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/ai/indoor-hacks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          budgetTier,
          householdConditions: { cookingType, dustLevel, homeType, notes },
          aqiData,
          profile,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to generate indoor recommendations.');
      setAiVerdict(data.ventilationVerdict || null);
      setAiSuggestions(data.suggestions || []);
    } catch (err: any) {
      setAiError(err?.message || 'Unable to generate personalized indoor tips.');
    } finally {
      setAiLoading(false);
    }
  };

  const displayedList =
    aiSuggestions && aiSuggestions.length > 0 && aiSuggestions[0].budgetTier === budgetTier
      ? aiSuggestions
      : CURATED_HACKS[budgetTier];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display tracking-tight">
          Breathe Better Indoors
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
          Practical indoor air quality guidance tailored to your budget and live outdoor conditions—with honest benefits and clear limitations.
        </p>
      </div>

      {/* Live Outdoor-to-Indoor Ventilation Verdict */}
      <div
        className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          outdoorSafeToVentilate
            ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30'
            : 'border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30'
        }`}
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
            Live Ventilation Check · {aqiData?.locationName || profile.locationName}
            {currentAqi !== null ? ` · AQI ${currentAqi} (${cat?.label})` : ''}
          </p>
          <p className="text-sm text-[#111814] dark:text-neutral-100 leading-relaxed">
            {aiVerdict ||
              (outdoorSafeToVentilate
                ? 'Outdoor air is currently favorable for cross-ventilation. Open windows on opposite sides of your home for 15–20 minutes to flush indoor CO₂ and cooking buildup.'
                : 'Outdoor particulate levels are elevated right now. Keep exterior windows and balcony doors closed, run indoor filtration if available, and check the afternoon forecast for a cleaner ventilation window.')}
          </p>
        </div>
        <Home className="w-6 h-6 shrink-0 text-emerald-700 dark:text-emerald-400 hidden sm:block" />
      </div>

      {/* Budget Tier Segmented Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Indoor solution budget tiers"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"
        >
          {BUDGET_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={budgetTier === tab.id}
              onClick={() => setBudgetTier(tab.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                budgetTier === tab.id
                  ? 'bg-white dark:bg-[#151B19] text-[#111814] dark:text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111814] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Household Customizer + Suggestions Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-5 space-y-4"
        >
          <h2 className="text-base font-semibold font-display">Tailor to Your Home</h2>
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Home Layout
            </label>
            <input
              type="text"
              value={homeType}
              maxLength={100}
              onChange={(e) => setHomeType(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Cooking Fuel & Exhaust
            </label>
            <input
              type="text"
              value={cookingType}
              maxLength={100}
              onChange={(e) => setCookingType(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Dust & Window Draft Conditions
            </label>
            <input
              type="text"
              value={dustLevel}
              maxLength={120}
              onChange={(e) => setDustLevel(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Optional Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              maxLength={250}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., ground-floor apartment facing main road, elderly parents"
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
            />
          </div>

          {aiError && (
            <p className="text-xs text-red-600 dark:text-red-400">{aiError}</p>
          )}

          <button
            type="submit"
            disabled={aiLoading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-60"
          >
            {aiLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Personalizing Guide...
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                Generate AI Household Plan
              </>
            )}
          </button>

          {/* Scientific Reality Check on Houseplants */}
          <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-start gap-2.5 text-xs text-neutral-600 dark:text-neutral-400">
            <Info className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="text-[#111814] dark:text-neutral-200">Evidence Note:</strong>{' '}
              While indoor plants support comfort and wellbeing, peer-reviewed building science confirms houseplants alone cannot remove urban PM2.5 or meaningfully purify room air compared to source control and mechanical HEPA filtration.
            </p>
          </div>
        </form>

        {/* Suggestions List */}
        <div className="lg:col-span-8 space-y-4">
          {displayedList.map((hack, idx) => (
            <div
              key={`${hack.title}-${idx}`}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold font-display">{hack.title}</h3>
                <span className="text-xs font-tabular font-medium text-emerald-700 dark:text-emerald-400">
                  {hack.estimatedCostInr} · {hack.ventilationRelevance}
                </span>
              </div>

              <p className="text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed">
                {hack.actionSteps}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 text-xs">
                <div className="space-y-1">
                  <p className="font-semibold text-emerald-800 dark:text-emerald-400">
                    Expected Benefit
                  </p>
                  <p className="text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {hack.expectedBenefit}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-amber-800 dark:text-amber-400 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Limitations to Know
                  </p>
                  <p className="text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {hack.limitations}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
