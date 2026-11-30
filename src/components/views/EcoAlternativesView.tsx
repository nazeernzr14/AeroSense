import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Leaf, Loader2, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  EMISSION_FACTORS_KG_PER_KM,
  getDisplayAqi,
  GRID_CO2_KG_PER_KWH,
  IDLING_CO2_KG_PER_MIN,
} from '../../utils/aqi';

type ModeKey = keyof typeof EMISSION_FACTORS_KG_PER_KM;

const ECO_GUIDE_CARDS = [
  {
    title: 'Public Transportation (Metro & Electric Bus)',
    benefit: 'Cuts per-passenger commute CO₂e by ~60–80% vs. a solo petrol car and lowers street-level NO₂.',
    explanation:
      'Shifting regular office or campus commutes onto rail or bus corridors replaces dozens of individual tailpipes during rush-hour inversion peaks.',
    dataNote: 'Based on ~35 g/pkm (electric metro) and ~68 g/pkm (city bus) vs. ~171 g/pkm (solo petrol car).',
  },
  {
    title: 'Walking (When AQI & Route Conditions Permit)',
    benefit: 'Zero tailpipe emissions plus lower neighborhood congestion on short trips under 2 km.',
    explanation:
      'Choose tree-lined residential side streets rather than arterial highways where vehicle exhaust is concentrated—and verify AQI is Moderate or better before brisk walks.',
    dataNote: '0 g CO₂e/km; check live AQI first during winter smog episodes.',
  },
  {
    title: 'Cycling on Low-Traffic Windows',
    benefit: 'Zero tailpipe emissions for 2–8 km errands and commutes.',
    explanation:
      'Because cycling raises breathing rate, check BreatheWise’s hourly forecast and use shaded back-streets or a fitted N95 mask if AQI climbs above 100.',
    dataNote: '0 g CO₂e/km tailpipe emissions.',
  },
  {
    title: 'Carpooling (3+ Commuters)',
    benefit: 'Divides per-person vehicle emissions by the number of occupants (~66% drop with 3 riders).',
    explanation:
      'When public transit does not cover a route directly, sharing a single vehicle removes 2 extra cars from signal queues and reduces brake/tire particulate wear.',
    dataNote: '~57 g CO₂e/pkm at 3 occupants vs. ~171 g/pkm solo.',
  },
  {
    title: 'Switching Off Engine Idling at Signals',
    benefit: 'Eliminates localized exhaust clouds right where pedestrians, cyclists, and children breathe.',
    explanation:
      'Turning off the ignition during waits over 30–45 seconds at red lights, railway crossings, or school pickups saves fuel immediately without harming modern starters.',
    dataNote: '~0.025 L petrol/min ≈ 58 g CO₂e/min avoided (US EPA / NRCan estimates).',
  },
  {
    title: 'Energy-Efficient Household Habits',
    benefit: 'Lowers regional coal/gas thermal power emissions that contribute to secondary PM2.5.',
    explanation:
      'Setting AC to 24–26°C, using LED lighting, cold-water laundry cycles, and unplugging idle appliances trims household electricity demand every day.',
    dataNote: 'India CEA grid baseline ≈ 0.71 kg CO₂e per kWh saved.',
  },
];

export function EcoAlternativesView() {
  const { aqiData, aqiScale } = useApp();

  const [dailyKm, setDailyKm] = useState(16);
  const [fromMode, setFromMode] = useState<ModeKey>('petrol_car_solo');
  const [toMode, setToMode] = useState<ModeKey>('metro_rail');
  const [idlingMinutes, setIdlingMinutes] = useState(12);
  const [kwhSavedPerDay, setKwhSavedPerDay] = useState(2.5);

  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const calc = useMemo(() => {
    const commuteDays = 250; // 5 days/week * 50 weeks
    const fromFactor = EMISSION_FACTORS_KG_PER_KM[fromMode].kgPerKm;
    const toFactor = EMISSION_FACTORS_KG_PER_KM[toMode].kgPerKm;

    const currentAnnualCommute = Math.round(dailyKm * fromFactor * commuteDays);
    const newAnnualCommute = Math.round(dailyKm * toFactor * commuteDays);
    const annualCommuteCo2Kg = Math.max(0, currentAnnualCommute - newAnnualCommute);

    const annualIdlingCo2Kg = Math.round(idlingMinutes * IDLING_CO2_KG_PER_MIN * 300);
    const annualEnergyCo2Kg = Math.round(kwhSavedPerDay * GRID_CO2_KG_PER_KWH * 365);
    const totalAnnualCo2Kg = annualCommuteCo2Kg + annualIdlingCo2Kg + annualEnergyCo2Kg;

    const chartData = [
      {
        name: 'Current Commute',
        co2Kg: currentAnnualCommute,
      },
      {
        name: 'New Commute',
        co2Kg: newAnnualCommute,
      },
      {
        name: 'Idling Saved',
        co2Kg: annualIdlingCo2Kg,
      },
      {
        name: 'Energy Saved',
        co2Kg: annualEnergyCo2Kg,
      },
    ];

    return {
      currentAnnualCommute,
      newAnnualCommute,
      annualCommuteCo2Kg,
      annualIdlingCo2Kg,
      annualEnergyCo2Kg,
      totalAnnualCo2Kg,
      chartData,
    };
  }, [dailyKm, fromMode, toMode, idlingMinutes, kwhSavedPerDay]);

  const handleExplainImpact = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/ai/impact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metrics: {
            fromMode: EMISSION_FACTORS_KG_PER_KM[fromMode].label,
            toMode: EMISSION_FACTORS_KG_PER_KM[toMode].label,
            dailyKm,
            idlingMinutes,
            kwhSavedPerDay,
            annualCommuteCo2Kg: calc.annualCommuteCo2Kg,
            annualIdlingCo2Kg: calc.annualIdlingCo2Kg,
            annualEnergyCo2Kg: calc.annualEnergyCo2Kg,
            totalAnnualCo2Kg: calc.totalAnnualCo2Kg,
          },
          aqiData,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Could not generate explanation.');
      setAiExplanation(json.explanation);
    } catch (err: any) {
      setAiError(err?.message || 'Impact explainer unavailable.');
    } finally {
      setAiLoading(false);
    }
  };

  const liveAqi = aqiData ? getDisplayAqi(aqiData.current, aqiScale) : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold font-display tracking-tight">
          Eco-Friendly Alternatives & Understand Your Impact
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
          Explore low-emission urban habits and calculate transparent CO₂e reductions backed by published DEFRA, US EPA, and CEA emission factors.
        </p>
      </div>

      {/* Interactive "Understand Your Impact" Calculator */}
      <section className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-neutral-100 dark:border-neutral-800">
          <div>
            <h2 className="text-lg font-semibold font-display">Understand Your Impact</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Adjust daily commute, engine idling, and household electricity habits to compare transparent annual emissions
            </p>
          </div>
          {liveAqi !== null && liveAqi > 150 && (
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
              High AQI ({liveAqi}) today — prefer enclosed transit over outdoor cycling
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls */}
          <div className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Current Mode
                </label>
                <select
                  value={fromMode}
                  onChange={(e) => setFromMode(e.target.value as ModeKey)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
                >
                  {Object.entries(EMISSION_FACTORS_KG_PER_KM).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Cleaner Alternative
                </label>
                <select
                  value={toMode}
                  onChange={(e) => setToMode(e.target.value as ModeKey)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
                >
                  {Object.entries(EMISSION_FACTORS_KG_PER_KM).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-neutral-700 dark:text-neutral-300">
                  Daily Round-Trip Commute
                </span>
                <span className="font-tabular font-semibold">{dailyKm} km/day</span>
              </div>
              <input
                type="range"
                min={2}
                max={60}
                value={dailyKm}
                onChange={(e) => setDailyKm(Number(e.target.value))}
                className="w-full accent-emerald-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-neutral-700 dark:text-neutral-300">
                  Vehicle Idling Avoided Daily
                </span>
                <span className="font-tabular font-semibold">{idlingMinutes} min/day</span>
              </div>
              <input
                type="range"
                min={0}
                max={45}
                value={idlingMinutes}
                onChange={(e) => setIdlingMinutes(Number(e.target.value))}
                className="w-full accent-emerald-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-neutral-700 dark:text-neutral-300">
                  Household Electricity Saved Daily
                </span>
                <span className="font-tabular font-semibold">{kwhSavedPerDay} kWh/day</span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={0.5}
                value={kwhSavedPerDay}
                onChange={(e) => setKwhSavedPerDay(Number(e.target.value))}
                className="w-full accent-emerald-700"
              />
            </div>

            <button
              type="button"
              disabled={aiLoading}
              onClick={() => void handleExplainImpact()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-60"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Explaining Your Impact...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Explain Why These Choices Matter (AI)
                </>
              )}
            </button>
          </div>

          {/* Results & Chart */}
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30">
                <p className="text-[11px] text-neutral-600 dark:text-neutral-400">Total Est. Saved</p>
                <p className="text-xl font-bold font-tabular text-[#14532D] dark:text-emerald-400 mt-0.5">
                  {calc.totalAnnualCo2Kg} kg
                </p>
                <p className="text-[10px] text-neutral-500">CO₂e / year</p>
              </div>
              <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFBF9] dark:bg-[#0D1110]">
                <p className="text-[11px] text-neutral-500">Commute Shift</p>
                <p className="text-xl font-bold font-tabular mt-0.5">{calc.annualCommuteCo2Kg} kg</p>
                <p className="text-[10px] text-neutral-500">250 workdays</p>
              </div>
              <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFBF9] dark:bg-[#0D1110]">
                <p className="text-[11px] text-neutral-500">Less Idling</p>
                <p className="text-xl font-bold font-tabular mt-0.5">{calc.annualIdlingCo2Kg} kg</p>
                <p className="text-[10px] text-neutral-500">300 days/yr</p>
              </div>
              <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFBF9] dark:bg-[#0D1110]">
                <p className="text-[11px] text-neutral-500">Energy Saved</p>
                <p className="text-xl font-bold font-tabular mt-0.5">{calc.annualEnergyCo2Kg} kg</p>
                <p className="text-[10px] text-neutral-500">0.71 kg/kWh</p>
              </div>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={calc.chartData} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-neutral-200 dark:text-neutral-800" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#737373" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#737373" unit="kg" />
                  <Tooltip />
                  <Bar dataKey="co2Kg" name="Annual kg CO₂e" fill="#059669" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
              <strong>Calculation Methodology:</strong> Commute = km/day × 250 days × (current factor {EMISSION_FACTORS_KG_PER_KM[fromMode].kgPerKm} − alternative factor {EMISSION_FACTORS_KG_PER_KM[toMode].kgPerKm} kg CO₂e/km). Idling = min/day × 300 days × 0.058 kg/min. Electricity = kWh/day × 365 × 0.71 kg/kWh (India CEA baseline).
            </p>
          </div>
        </div>

        {aiError && <p className="text-xs text-red-600 dark:text-red-400">{aiError}</p>}

        {aiExplanation && (
          <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/30 text-sm text-neutral-800 dark:text-neutral-100 leading-relaxed whitespace-pre-wrap">
            {aiExplanation}
          </div>
        )}
      </section>

      {/* Eco-Friendly Alternatives Guide */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold font-display">
          Low-Emission Urban Lifestyle Alternatives
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ECO_GUIDE_CARDS.map((card) => (
            <div
              key={card.title}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                  <Leaf className="w-4 h-4 shrink-0" />
                  <h3 className="text-sm font-semibold font-display text-[#111814] dark:text-white">
                    {card.title}
                  </h3>
                </div>
                <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300 leading-relaxed">
                  {card.benefit}
                </p>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {card.explanation}
                </p>
              </div>
              <p className="text-[11px] font-tabular text-neutral-500 dark:text-neutral-400 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                {card.dataNote}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
