import { useEffect } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CalendarClock,
  Crosshair,
  Droplets,
  Home,
  Loader2,
  MapPin,
  MessageSquare,
  RefreshCw,
  Thermometer,
  Wind,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  getAqiCategory,
  getBestForecastWindow,
  getDisplayAqi,
  REPORT_CATEGORY_META,
  REPORT_STATUS_META,
} from '../../utils/aqi';

export function OverviewView() {
  const {
    profile,
    aqiData,
    aqiLoading,
    aqiScale,
    refreshAirQuality,
    requestGeolocation,
    geoLoading,
    dailyAdvice,
    dailyAdviceLoading,
    refreshDailyAdvice,
    dailyPlan,
    reports,
    setActiveView,
  } = useApp();

  // Fetch initial AI daily advice once AQI loads
  useEffect(() => {
    if (aqiData && !dailyAdvice && !dailyAdviceLoading) {
      void refreshDailyAdvice();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aqiData?.locationName, aqiData?.updatedAt]);

  const currentAqi = aqiData ? getDisplayAqi(aqiData.current, aqiScale) : null;
  const cat = currentAqi !== null ? getAqiCategory(currentAqi, aqiScale) : null;
  const bestWindow = aqiData ? getBestForecastWindow(aqiData.hourly, aqiScale) : null;

  const chartData = (aqiData?.hourly || []).slice(12, 36).map((pt) => ({
    label: pt.label,
    aqi: aqiScale === 'india' ? pt.indiaAqi : pt.usAqi,
    pm25: pt.pm25,
  }));

  const firstName = profile.name.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      {/* Header Welcome Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
            {aqiData ? (
              <>
                {aqiData.locationName} ·{' '}
                {aqiData.isDemo ? 'Sample Demo Data' : aqiData.source} · Updated{' '}
                <span className="font-tabular">
                  {new Date(aqiData.updatedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </>
            ) : (
              'Fetching live air quality and weather telemetry...'
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={geoLoading}
            onClick={() => void requestGeolocation()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#151B19] hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
          >
            {geoLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Crosshair className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            )}
            Use GPS
          </button>
          <button
            type="button"
            disabled={aqiLoading}
            onClick={() => void refreshAirQuality()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#151B19] hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${aqiLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Main AQI Card */}
        <div className="md:col-span-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                {aqiScale === 'india' ? 'India National AQI (CPCB)' : 'US EPA Air Quality Index'}
              </p>
              <div className="flex items-baseline gap-3 mt-2">
                <span className="text-5xl font-bold font-tabular tracking-tight">
                  {aqiLoading && !aqiData ? '—' : currentAqi}
                </span>
                <span className={`text-sm font-semibold ${cat?.textClass || ''}`}>
                  {cat?.label || 'Loading'}
                </span>
              </div>
            </div>
            <div
              className="w-3 h-12 rounded-full shrink-0"
              style={{ backgroundColor: cat?.colorHex || '#059669' }}
              aria-hidden="true"
            />
          </div>

          <div className="space-y-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {cat?.outdoorAdvice || 'Evaluating current dispersion conditions...'}
            </p>
            {bestWindow && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Cleanest upcoming forecast window:{' '}
                <strong className="font-tabular text-[#111814] dark:text-white">
                  {bestWindow.label} (AQI {bestWindow.aqi})
                </strong>
              </p>
            )}
          </div>
        </div>

        {/* Pollutants & Weather Metrics */}
        <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            {
              label: 'PM2.5 Fine Particles',
              value: aqiData ? `${aqiData.current.pm25}` : '—',
              unit: 'µg/m³',
              sub: 'WHO 24h guideline: 15 µg/m³',
              icon: Wind,
            },
            {
              label: 'PM10 Coarse Dust',
              value: aqiData ? `${aqiData.current.pm10}` : '—',
              unit: 'µg/m³',
              sub: 'Road & construction dust',
              icon: Wind,
            },
            {
              label: 'Temperature',
              value: aqiData ? `${aqiData.current.temperature}°C` : '—',
              unit: '',
              sub: aqiData?.current.weatherLabel || 'Checking weather',
              icon: Thermometer,
            },
            {
              label: 'Relative Humidity',
              value: aqiData ? `${aqiData.current.humidity}%` : '—',
              unit: '',
              sub: 'Affects smog haze density',
              icon: Droplets,
            },
            {
              label: 'Wind Speed',
              value: aqiData ? `${aqiData.current.windSpeed}` : '—',
              unit: 'km/h',
              sub:
                (aqiData?.current.windSpeed ?? 0) < 7
                  ? 'Low wind slows dispersion'
                  : 'Moderate dispersion flow',
              icon: Wind,
            },
            {
              label: 'Nitrogen Dioxide',
              value: aqiData ? `${aqiData.current.no2}` : '—',
              unit: 'µg/m³',
              sub: 'Traffic & combustion indicator',
              icon: Wind,
            },
          ].map((metric) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.label}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-4 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
                  <span className="text-xs font-medium truncate">{metric.label}</span>
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold font-tabular">{metric.value}</span>
                  {metric.unit && (
                    <span className="text-xs text-neutral-500 font-tabular">{metric.unit}</span>
                  )}
                </div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                  {metric.sub}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Action Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: 'Ask AI Assistant',
            desc: 'Live Q&A on today’s air',
            view: 'ai-assistant' as const,
            icon: MessageSquare,
          },
          {
            label: 'Build Daily Plan',
            desc: 'Hour-by-hour safe routine',
            view: 'daily-planner' as const,
            icon: CalendarClock,
          },
          {
            label: 'Indoor Air Hacks',
            desc: 'Ventilation & budget fixes',
            view: 'indoor-hacks' as const,
            icon: Home,
          },
          {
            label: 'Report Pollution',
            desc: 'Pin local smog or burning',
            view: 'community-reports' as const,
            icon: MapPin,
          },
        ].map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.label}
              type="button"
              onClick={() => setActiveView(act.view)}
              className="text-left p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] hover:border-emerald-600/60 dark:hover:border-emerald-500/50 transition-colors group"
            >
              <div className="flex items-center justify-between">
                <Icon className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors" />
              </div>
              <p className="text-sm font-semibold font-display mt-2.5">{act.label}</p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{act.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Trend Chart + AI Daily Advice */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 24h Trend Chart */}
        <div className="lg:col-span-7 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold font-display">24-Hour Air Quality Trend</h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Past 12 hours and upcoming 12-hour dispersion forecast ({aqiScale === 'india' ? 'India NAQI' : 'US AQI'})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('air-quality')}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Full breakdown
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="overviewAqiGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-neutral-200 dark:text-neutral-800" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11 }}
                  stroke="#737373"
                  interval={3}
                />
                <YAxis tick={{ fontSize: 11 }} stroke="#737373" />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #d4d4d4',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="aqi"
                  name={aqiScale === 'india' ? 'India NAQI' : 'US AQI'}
                  stroke="#059669"
                  strokeWidth={2}
                  fill="url(#overviewAqiGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Daily Advice */}
        <div className="lg:col-span-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold font-display">AI Daily Air Briefing</h2>
              <button
                type="button"
                disabled={dailyAdviceLoading || !aqiData}
                onClick={() => void refreshDailyAdvice()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${dailyAdviceLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {dailyAdviceLoading ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-3/4" />
                <div className="h-3 bg-neutral-200 dark:bg-neutral-800 rounded w-full" />
                <div className="h-3 bg-neutral-200 dark:bg-neutral-800 rounded w-5/6" />
                <div className="h-16 bg-neutral-100 dark:bg-neutral-800/60 rounded-lg" />
              </div>
            ) : dailyAdvice ? (
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-semibold text-[#111814] dark:text-white">
                    {dailyAdvice.headline}
                  </p>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1 leading-relaxed">
                    {dailyAdvice.summary}
                  </p>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  {dailyAdvice.topActions?.slice(0, 3).map((act, i) => (
                    <div key={i} className="space-y-0.5">
                      <p className="text-xs font-semibold text-[#111814] dark:text-neutral-100">
                        {i + 1}. {act.title}
                      </p>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        {act.why}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {cat?.description || 'Generate a live Gemini briefing grounded in today’s exact PM2.5, wind speed, and hourly forecast.'}
                </p>
                <button
                  type="button"
                  onClick={() => void refreshDailyAdvice()}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 rounded-lg"
                >
                  Generate Daily Advice
                </button>
              </div>
            )}
          </div>

          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            Grounded in {aqiData?.isDemo ? 'labeled demo data' : 'live Open-Meteo telemetry'} · Informational guidance only.
          </p>
        </div>
      </div>

      {/* Bottom Split: Today's Planner Preview + Recent Community Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Planner */}
        <div className="lg:col-span-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold font-display">Today’s Smart Plan</h2>
            <button
              type="button"
              onClick={() => setActiveView('daily-planner')}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              {dailyPlan ? 'Edit & Regenerate' : 'Create Plan'}
            </button>
          </div>

          {dailyPlan && dailyPlan.items.length > 0 ? (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {dailyPlan.items.slice(0, 4).map((slot) => (
                <div key={slot.id} className="py-3 flex items-start gap-4">
                  <span className="text-xs font-tabular font-semibold text-emerald-700 dark:text-emerald-400 w-20 shrink-0 pt-0.5">
                    {slot.time}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium text-[#111814] dark:text-white">
                      {slot.activity}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2">
                      {slot.reasoning}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-6 space-y-3">
              <p className="text-sm text-neutral-600 dark:text-neutral-300">
                You haven’t generated today’s air-safe routine yet. Build a schedule based on actual hourly PM2.5 forecasts rather than guessing safe times.
              </p>
              <button
                type="button"
                onClick={() => setActiveView('daily-planner')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 rounded-lg"
              >
                <CalendarClock className="w-4 h-4" />
                Open AI Daily Planner
              </button>
            </div>
          )}
        </div>

        {/* Recent Community Reports */}
        <div className="lg:col-span-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold font-display">Recent Community Reports</h2>
            <button
              type="button"
              onClick={() => setActiveView('community-reports')}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              View Map & Report
            </button>
          </div>

          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {reports.slice(0, 4).map((rep) => {
              const catMeta = REPORT_CATEGORY_META[rep.category];
              const statusMeta = REPORT_STATUS_META[rep.status];
              return (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => setActiveView('community-reports')}
                  className="w-full text-left py-3 hover:bg-neutral-50 dark:hover:bg-neutral-800/40 -mx-2 px-2 rounded-lg transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span>
                      {catMeta.label} · {rep.locationLabel}
                    </span>
                    <span className={`font-medium ${statusMeta.className}`}>
                      {statusMeta.label}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#111814] dark:text-white truncate">
                    {rep.title}
                  </p>
                  <p className="text-[11px] text-neutral-500 font-tabular">
                    {rep.confirmationsCount} confirmations · Reported by {rep.reporterAlias}
                    {rep.isSample ? ' · Sample Data' : ''}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
