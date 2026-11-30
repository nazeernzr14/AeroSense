import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Crosshair, Loader2, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getAqiCategory, getDisplayAqi } from '../../utils/aqi';

export function AirQualityView() {
  const {
    aqiData,
    aqiLoading,
    aqiError,
    aqiScale,
    setAqiScale,
    refreshAirQuality,
    requestGeolocation,
    geoLoading,
  } = useApp();

  const [windowMode, setWindowMode] = useState<'all' | 'history' | 'forecast'>('all');
  const [chartMetric, setChartMetric] = useState<'aqi' | 'particulates'>('aqi');

  const currentAqi = aqiData ? getDisplayAqi(aqiData.current, aqiScale) : null;
  const cat = currentAqi !== null ? getAqiCategory(currentAqi, aqiScale) : null;

  const filteredHourly = (aqiData?.hourly || []).filter((pt) => {
    if (windowMode === 'history') return !pt.isForecast;
    if (windowMode === 'forecast') return pt.isForecast;
    return true;
  });

  const chartData = filteredHourly.map((pt) => ({
    label: pt.label,
    aqi: aqiScale === 'india' ? pt.indiaAqi : pt.usAqi,
    pm25: pt.pm25,
    pm10: pt.pm10,
    wind: pt.windSpeed,
    phase: pt.isForecast ? 'Forecast' : 'Historical',
  }));

  return (
    <div className="space-y-6">
      {/* Header & Scale Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight">
            Smart Air Quality & Weather Monitor
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            {aqiData ? (
              <>
                Source: {aqiData.source} · Last updated{' '}
                <span className="font-tabular">
                  {new Date(aqiData.updatedAt).toLocaleString()}
                </span>
              </>
            ) : (
              'Loading atmospheric telemetry...'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Interactive Scale Segmented Control */}
          <div className="flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setAqiScale('us')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                aqiScale === 'us'
                  ? 'bg-white dark:bg-[#151B19] text-[#111814] dark:text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              US EPA AQI
            </button>
            <button
              type="button"
              onClick={() => setAqiScale('india')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                aqiScale === 'india'
                  ? 'bg-white dark:bg-[#151B19] text-[#111814] dark:text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              India NAQI
            </button>
          </div>

          <button
            type="button"
            disabled={geoLoading}
            onClick={() => void requestGeolocation()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#151B19] hover:bg-neutral-50 dark:hover:bg-neutral-800 whitespace-nowrap"
          >
            {geoLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crosshair className="w-3.5 h-3.5" />}
            Detect Location
          </button>

          <button
            type="button"
            disabled={aqiLoading}
            onClick={() => void refreshAirQuality()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 text-white whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${aqiLoading ? 'animate-spin' : ''}`} />
            Refresh Live Data
          </button>
        </div>
      </div>

      {aqiError && (
        <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200">
          {aqiError}
        </div>
      )}

      {/* Primary Status Banner Card */}
      {aqiData && cat && (
        <div
          className={`rounded-xl border p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 ${cat.bgClass} ${cat.borderClass}`}
        >
          <div className="lg:col-span-5 space-y-2">
            <p className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
              {aqiData.locationName} · {aqiData.lat.toFixed(3)}, {aqiData.lng.toFixed(3)}
            </p>
            <div className="flex items-baseline gap-4">
              <span className="text-6xl font-bold font-tabular tracking-tight text-[#111814] dark:text-white">
                {currentAqi}
              </span>
              <div>
                <p className={`text-lg font-bold font-display ${cat.textClass}`}>{cat.label}</p>
                <p className="text-xs text-neutral-600 dark:text-neutral-300">
                  {aqiScale === 'india' ? 'India CPCB Scale (0–500)' : 'US EPA Scale (0–500)'}
                </p>
              </div>
            </div>
            <p className="text-sm text-neutral-700 dark:text-neutral-200 pt-1 leading-relaxed">
              {cat.description}
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 lg:pt-0 lg:border-l lg:border-black/10 dark:lg:border-white/10 lg:pl-6">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                Outdoor Exposure Guidance
              </p>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {cat.outdoorAdvice}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                Respiratory Mask Guidance
              </p>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {cat.maskGuidance}
              </p>
            </div>
            <div className="sm:col-span-2 pt-2 border-t border-black/10 dark:border-white/10 flex flex-wrap gap-x-6 gap-y-1 text-xs text-neutral-700 dark:text-neutral-200 font-tabular">
              <span>Weather: {aqiData.current.weatherLabel}</span>
              <span>Temp: {aqiData.current.temperature}°C (Feels {aqiData.current.apparentTemperature}°C)</span>
              <span>Humidity: {aqiData.current.humidity}%</span>
              <span>Wind: {aqiData.current.windSpeed} km/h</span>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Pollutant Breakdown Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          {
            name: 'PM2.5',
            val: aqiData?.current.pm25,
            unit: 'µg/m³',
            note: 'Fine combustion & smog particles',
          },
          {
            name: 'PM10',
            val: aqiData?.current.pm10,
            unit: 'µg/m³',
            note: 'Coarse road & construction dust',
          },
          {
            name: 'NO₂',
            val: aqiData?.current.no2,
            unit: 'µg/m³',
            note: 'Vehicle exhaust & diesel plumes',
          },
          {
            name: 'Ozone (O₃)',
            val: aqiData?.current.ozone,
            unit: 'µg/m³',
            note: 'Photochemical afternoon smog',
          },
          {
            name: 'SO₂',
            val: aqiData?.current.so2,
            unit: 'µg/m³',
            note: 'Industrial & power generation',
          },
          {
            name: 'CO',
            val: aqiData?.current.co,
            unit: 'µg/m³',
            note: 'Incomplete fuel combustion',
          },
        ].map((p) => (
          <div
            key={p.name}
            className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-4 space-y-1.5"
          >
            <p className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">{p.name}</p>
            <p className="text-2xl font-bold font-tabular">
              {p.val !== undefined ? p.val : '—'}
            </p>
            <p className="text-[11px] font-tabular text-neutral-500">{p.unit}</p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug pt-1">
              {p.note}
            </p>
          </div>
        ))}
      </div>

      {/* Historical & Forecast Interactive Chart */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold font-display">
              Historical & Hourly Forecast Trends
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Compare past 24h dispersion against the next 24h forecast to spot cleaner outdoor windows
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              {(
                [
                  { id: 'all', label: '48h Full' },
                  { id: 'history', label: 'Past 24h' },
                  { id: 'forecast', label: 'Next 24h' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWindowMode(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                    windowMode === tab.id
                      ? 'bg-white dark:bg-[#151B19] text-[#111814] dark:text-white shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setChartMetric('aqi')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                  chartMetric === 'aqi'
                    ? 'bg-white dark:bg-[#151B19] text-[#111814] dark:text-white shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                AQI Curve
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('particulates')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                  chartMetric === 'particulates'
                    ? 'bg-white dark:bg-[#151B19] text-[#111814] dark:text-white shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                PM2.5 vs PM10
              </button>
            </div>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartMetric === 'aqi' ? (
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="aqiDetailGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-neutral-200 dark:text-neutral-800" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#737373" interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 11 }} stroke="#737373" />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="aqi"
                  name={aqiScale === 'india' ? 'India NAQI' : 'US AQI'}
                  stroke="#059669"
                  strokeWidth={2}
                  fill="url(#aqiDetailGrad)"
                />
              </AreaChart>
            ) : (
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-neutral-200 dark:text-neutral-800" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#737373" interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 11 }} stroke="#737373" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="pm25" name="PM2.5 (µg/m³)" fill="#14532D" radius={[3, 3, 0, 0]} />
                <Bar dataKey="pm10" name="PM10 (µg/m³)" fill="#10B981" radius={[3, 3, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Why Weather Matters Context */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold font-display">Why Winter Mornings Spike</h3>
          <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
            Cool overnight surfaces create a thermal inversion layer that traps vehicle exhaust and biomass smoke close to ground level until midday sunlight warms the air and lifts the boundary layer.
          </p>
        </div>
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold font-display">Wind & Dispersion</h3>
          <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
            Wind speeds below 7 km/h allow urban PM2.5 to accumulate rapidly near busy corridors. Higher afternoon winds typically dilute local hotspots and open safer ventilation windows.
          </p>
        </div>
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold font-display">Data Provenance</h3>
          <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
            Live readings are pulled directly from Open-Meteo’s global air quality (CAMS/satellite assimilation) and meteorological models. If unreachable, BreatheWise AI transparently labels demo data.
          </p>
        </div>
      </div>
    </div>
  );
}
