import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CalendarClock,
  Home,
  Leaf,
  MapPin,
  MessageSquare,
  Shield,
  Wind,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  EMISSION_FACTORS_KG_PER_KM,
  getAqiCategory,
  getDisplayAqi,
} from '../utils/aqi';

const HERO_IMG = '/src/assets/images/hero_city_air_split_1796016064324.jpg';
const INDOOR_IMG = '/src/assets/images/indoor_clean_living_1796016065469.jpg';
const TRANSIT_IMG = '/src/assets/images/eco_urban_transit_1796016066093.jpg';

export function LandingPage() {
  const { navigateToDashboard, aqiData, aqiScale } = useApp();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [indoorImgFailed, setIndoorImgFailed] = useState(false);
  const [transitImgFailed, setTransitImgFailed] = useState(false);

  const liveAqi = aqiData ? getDisplayAqi(aqiData.current, aqiScale) : null;
  const liveCat = liveAqi !== null ? getAqiCategory(liveAqi, aqiScale) : null;
  const hourlyPreview = aqiData?.hourly?.slice(18, 30) || [];

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAFBF9] dark:bg-[#0D1110] text-[#111814] dark:text-[#ECF1EE]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FAFBF9]/90 dark:bg-[#0D1110]/90 backdrop-blur-md border-b border-neutral-200/80 dark:border-neutral-800/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text-element Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-lg font-bold tracking-tight font-display text-[#14532D] dark:text-emerald-400 whitespace-nowrap shrink-0"
          >
            BreatheWise AI
          </a>

          {/* Zone 2: 5 clean single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600 dark:text-neutral-300"
          >
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="hover:text-[#14532D] dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigateToDashboard('overview')}
              className="hover:text-[#14532D] dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigateToDashboard('ai-assistant')}
              className="hover:text-[#14532D] dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              AI Assistant
            </button>
            <button
              type="button"
              onClick={() => navigateToDashboard('community-reports')}
              className="hover:text-[#14532D] dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              Community
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="hover:text-[#14532D] dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              About
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => navigateToDashboard('overview')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
              <div className="space-y-6">
                <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                  Breathe Better. Live Smarter.
                </p>

                <h1
                  className="font-display font-bold tracking-tight text-balance text-[#111814] dark:text-white leading-[1.08]"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)' }}
                >
                  The Air You Breathe Matters.
                </h1>

                <p className="text-base lg:text-lg text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-xl">
                  Your intelligent companion for cleaner air, healthier routines and sustainable living. Real-time atmospheric telemetry meets grounded AI scheduling so families know when to ventilate, commute, or move indoors—and why.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigateToDashboard('overview')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Get Started
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('features')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#111814] dark:text-neutral-100 border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Explore Features
                  </button>
                </div>
              </div>

              {/* Animated Live Air Quality Visualization Strip */}
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-5 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {aqiData
                        ? `${aqiData.locationName} · ${aqiData.isDemo ? 'Sample Demo Data' : 'Live Open-Meteo Telemetry'}`
                        : 'Loading local air quality telemetry'}
                    </p>
                    <div className="flex items-baseline gap-3 mt-1">
                      <span className="text-3xl font-bold font-tabular text-[#111814] dark:text-white">
                        {liveAqi ?? '—'}
                      </span>
                      <span className={`text-sm font-semibold ${liveCat?.textClass || 'text-neutral-500'}`}>
                        {liveCat ? `${aqiScale === 'india' ? 'India NAQI' : 'US AQI'} · ${liveCat.label}` : 'Fetching...'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-neutral-600 dark:text-neutral-300 font-tabular">
                    <span>PM2.5 {aqiData ? `${aqiData.current.pm25} µg/m³` : '—'}</span>
                    <span aria-hidden="true">·</span>
                    <span>PM10 {aqiData ? `${aqiData.current.pm10} µg/m³` : '—'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{aqiData ? `${aqiData.current.temperature}°C` : '—'}</span>
                  </div>
                </div>

                {/* Animated Hourly Dispersion Bar Visualization */}
                <div className="space-y-1.5">
                  <div className="flex items-end gap-1.5 h-16" aria-label="12-hour PM2.5 trend visualization">
                    {(hourlyPreview.length > 0
                      ? hourlyPreview
                      : Array.from({ length: 12 }, (_, i) => ({
                          label: `${i * 2}:00`,
                          usAqi: 65 + (i % 5) * 18,
                          indiaAqi: 85 + (i % 5) * 24,
                          pm25: 35,
                        }))
                    ).map((pt, idx) => {
                      const val = aqiScale === 'india' ? pt.indiaAqi : pt.usAqi;
                      const heightPct = Math.max(16, Math.min(100, Math.round((val / 280) * 100)));
                      const barColor = getAqiCategory(val, aqiScale).colorHex;
                      return (
                        <div key={`${pt.label}-${idx}`} className="flex-1 flex flex-col items-center justify-end h-full">
                          <motion.div
                            initial={{ scaleY: 0 }}
                            animate={{ scaleY: 1 }}
                            transition={{ duration: 0.45, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1] }}
                            style={{
                              height: `${heightPct}%`,
                              backgroundColor: barColor,
                              transformOrigin: 'bottom',
                            }}
                            className="w-full rounded-t-sm opacity-85"
                            title={`${pt.label}: AQI ${val}`}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between text-[11px] font-tabular text-neutral-500 dark:text-neutral-400">
                    <span>{hourlyPreview[0]?.label || 'Past 6h'}</span>
                    <span>Hourly particulate dispersion</span>
                    <span>{hourlyPreview[hourlyPreview.length - 1]?.label || 'Next 6h'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Visual Column: Clean vs. Polluted City Illustration */}
            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[340px] lg:min-h-[480px] rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-[#151B19]">
                {!heroImgFailed ? (
                  <img
                    src={HERO_IMG}
                    alt="Urban skyline contrasting winter smog haze on the left with a clean forest-green sustainable city boulevard on the right"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-amber-900/20 via-neutral-200 to-emerald-900/20 dark:from-amber-950/40 dark:via-[#151B19] dark:to-emerald-950/40">
                    <Wind className="w-12 h-12 text-emerald-700 dark:text-emerald-400 mb-3" />
                    <p className="text-sm font-medium text-neutral-700 dark:text-neutral-200">
                      Urban Air Quality Contrast Visualization
                    </p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-6 text-white">
                  <p className="text-xs text-emerald-300 font-medium">
                    Winter Smog Navigation · Low-Emission Daily Routines
                  </p>
                  <p className="text-sm text-white/90 mt-1 max-w-md leading-relaxed">
                    Compare live PM2.5 spikes hour by hour, shift commutes and outdoor exercise to cleaner windows, and report local pollution hotspots.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Asymmetric Bento Feature Section */}
        <section
          id="features"
          className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111614] py-20"
        >
          <div className="max-w-7xl mx-auto px-6 space-y-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Core Capabilities
              </p>
              <h2 className="text-3xl font-bold font-display tracking-tight text-balance">
                Built to translate atmospheric data into everyday protection.
              </h2>
              <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                Every recommendation cites live pollutant metrics and explains the underlying mechanism—never guesswork or generic checklists.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Large Bento Card 1 */}
              <div className="md:col-span-7 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#FAFBF9] dark:bg-[#151B19] p-6 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      01 · Time-Specific Scheduling
                    </span>
                    <CalendarClock className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  </div>
                  <h3 className="text-xl font-semibold font-display">
                    AI Smart Daily Planner
                  </h3>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    Instead of assuming mornings are always safe—when winter thermal inversions often trap dense smog—BreatheWise AI maps your wake-up time, commute, and workout preferences directly onto hourly PM2.5 forecasts with safer indoor backups.
                  </p>
                </div>
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    Editable schedule · Hourly AQI reasoning
                  </span>
                  <button
                    type="button"
                    onClick={() => navigateToDashboard('daily-planner')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] dark:text-emerald-400 hover:underline"
                  >
                    Open Planner
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Bento Card 2: Indoor Air with Image */}
              <div className="md:col-span-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#FAFBF9] dark:bg-[#151B19] overflow-hidden flex flex-col">
                <div className="h-44 bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                  {!indoorImgFailed ? (
                    <img
                      src={INDOOR_IMG}
                      alt="Clean modern apartment living room with HEPA air purifier and sunlit greenery"
                      referrerPolicy="no-referrer"
                      onError={() => setIndoorImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Home className="w-8 h-8 text-emerald-700 dark:text-emerald-400" />
                    </div>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      02 · Free to ₹2,000+ Tiers
                    </span>
                    <h3 className="text-lg font-semibold font-display">
                      Breathe Better Indoors
                    </h3>
                    <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                      Honest indoor air guidance matched to your budget—covering cross-ventilation timing, kitchen smoke capture, and HEPA filtration with transparent limitations.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateToDashboard('indoor-hacks')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] dark:text-emerald-400 hover:underline self-start"
                  >
                    View Indoor Hacks
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Bento Card 3: AI Assistant */}
              <div className="md:col-span-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#FAFBF9] dark:bg-[#151B19] p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <MessageSquare className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  <h3 className="text-lg font-semibold font-display">
                    Grounded AI Assistant
                  </h3>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    Ask if jogging is safe today or when to open bedroom windows. Answers use your city’s live PM2.5, wind speed, and forecast—never fabricated numbers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateToDashboard('ai-assistant')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] dark:text-emerald-400 hover:underline self-start"
                >
                  Ask Assistant
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Bento Card 4: Community Map */}
              <div className="md:col-span-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#FAFBF9] dark:bg-[#151B19] p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <MapPin className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  <h3 className="text-lg font-semibold font-display">
                    Community Pollution Map
                  </h3>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    Pin garbage burning, construction dust, or industrial plumes on an interactive Google Map, confirm neighborhood sightings, and track status privately.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateToDashboard('community-reports')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] dark:text-emerald-400 hover:underline self-start"
                >
                  Explore Map
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Bento Card 5: Family Safety */}
              <div className="md:col-span-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#FAFBF9] dark:bg-[#151B19] p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <Shield className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  <h3 className="text-lg font-semibold font-display">
                    Family Protection Profiles
                  </h3>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    Tailored exposure precautions for children, adults, older adults, and sensitive household members—paired with non-repetitive severe AQI alerts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateToDashboard('family-protection')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] dark:text-emerald-400 hover:underline self-start"
                >
                  Family Guidance
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="max-w-7xl mx-auto px-6 py-20 space-y-12">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              How It Works
            </p>
            <h2 className="text-3xl font-bold font-display tracking-tight text-balance">
              Three steps from raw air readings to cleaner daily habits.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: '01. Measure Your Local Air',
                desc: 'Grant browser geolocation or search any city worldwide to pull timestamped Open-Meteo PM2.5, PM10, NO₂, O₃, wind speed, and 48-hour dispersion trends.',
              },
              {
                step: '02. Plan Around Hourly Windows',
                desc: 'Share your routine, household groups, and budget tier. Gemini analyzes the live hourly pollution curve to schedule safer outdoor windows and practical indoor adjustments.',
              },
              {
                step: '03. Reduce Impact Together',
                desc: 'Quantify commute and idling emission reductions with transparent emission factors, and log visible neighborhood pollution sources to protect your community.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="pt-6 border-t border-neutral-300 dark:border-neutral-700 space-y-3"
              >
                <h3 className="text-lg font-semibold font-display">{item.step}</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Environmental Impact Section */}
        <section
          id="about"
          className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111614] py-20"
        >
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Environmental Impact & Transparency
                </p>
                <h2 className="text-3xl font-bold font-display tracking-tight text-balance">
                  Small daily shifts compound across an entire city.
                </h2>
                <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  BreatheWise AI never exaggerates carbon claims. Our impact calculator uses published DEFRA, US EPA, and CEA emission factors so every household sees exactly how switching a 15 km daily commute or cutting traffic idling reduces local exhaust.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#FAFBF9] dark:bg-[#151B19]">
                  <p className="text-2xl font-bold font-tabular text-[#14532D] dark:text-emerald-400">
                    {Math.round(
                      (EMISSION_FACTORS_KG_PER_KM.petrol_car_solo.kgPerKm -
                        EMISSION_FACTORS_KG_PER_KM.metro_rail.kgPerKm) *
                        15 *
                        250
                    )}{' '}
                    kg
                  </p>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
                    Est. CO₂e saved/yr shifting a 15 km/day solo car commute to electric metro (250 days)
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#FAFBF9] dark:bg-[#151B19]">
                  <p className="text-2xl font-bold font-tabular text-[#14532D] dark:text-emerald-400">
                    ~58 g
                  </p>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
                    CO₂e avoided per minute of passenger car engine idling turned off at signals
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-[#FAFBF9] dark:bg-[#151B19]">
                  <p className="text-2xl font-bold font-tabular text-[#14532D] dark:text-emerald-400">
                    0% PII
                  </p>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
                    Personal contact details exposed on public community pollution reports
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigateToDashboard('eco-alternatives')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors"
                >
                  <Leaf className="w-4 h-4" />
                  Calculate Your Impact
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-[#151B19] aspect-[4/3]">
                {!transitImgFailed ? (
                  <img
                    src={TRANSIT_IMG}
                    alt="Electric elevated metro train above a shaded tree-lined cycling and pedestrian greenway"
                    referrerPolicy="no-referrer"
                    onError={() => setTransitImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6">
                    <Leaf className="w-10 h-10 text-emerald-700 dark:text-emerald-400" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-10 bg-[#FAFBF9] dark:bg-[#0D1110]">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="font-display font-bold text-[#14532D] dark:text-emerald-400">
              BreatheWise AI
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Breathe Better. Live Smarter. · Live data via Open-Meteo · Guidance is informational and does not replace medical advice.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-neutral-600 dark:text-neutral-400">
            <button
              type="button"
              onClick={() => navigateToDashboard('overview')}
              className="hover:text-[#14532D] dark:hover:text-emerald-400"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigateToDashboard('daily-planner')}
              className="hover:text-[#14532D] dark:hover:text-emerald-400"
            >
              Daily Planner
            </button>
            <button
              type="button"
              onClick={() => navigateToDashboard('indoor-hacks')}
              className="hover:text-[#14532D] dark:hover:text-emerald-400"
            >
              Indoor Air
            </button>
            <button
              type="button"
              onClick={() => navigateToDashboard('community-reports')}
              className="hover:text-[#14532D] dark:hover:text-emerald-400"
            >
              Community Map
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
