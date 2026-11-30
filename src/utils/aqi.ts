import type {
  AirQualityData,
  AqiScale,
  CommunityReport,
  HourlyAqiPoint,
  ReportCategory,
  ReportStatus,
} from '../types';

export interface AqiCategoryMeta {
  label: string;
  shortLabel: string;
  description: string;
  outdoorAdvice: string;
  maskGuidance: string;
  colorHex: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
}

/**
 * Computes an approximate India National AQI (CPCB) sub-index from PM2.5 (ug/m3) and PM10 (ug/m3).
 * Uses CPCB breakpoints published by Central Pollution Control Board, India.
 */
export function calculateIndiaNaqi(pm25: number, pm10: number): number {
  const calcSub = (c: number, bps: [number, number, number, number][]): number => {
    const val = Math.max(0, c);
    for (const [cLow, cHigh, iLow, iHigh] of bps) {
      if (val <= cHigh) {
        return Math.round(((iHigh - iLow) / (cHigh - cLow)) * (val - cLow) + iLow);
      }
    }
    return 500;
  };

  const pm25Bps: [number, number, number, number][] = [
    [0, 30, 0, 50],
    [30.1, 60, 51, 100],
    [60.1, 90, 101, 200],
    [90.1, 120, 201, 300],
    [120.1, 250, 301, 400],
    [250.1, 500, 401, 500],
  ];

  const pm10Bps: [number, number, number, number][] = [
    [0, 50, 0, 50],
    [50.1, 100, 51, 100],
    [100.1, 250, 101, 200],
    [250.1, 350, 201, 300],
    [350.1, 430, 301, 400],
    [430.1, 600, 401, 500],
  ];

  return Math.max(calcSub(pm25, pm25Bps), calcSub(pm10, pm10Bps));
}

export function getDisplayAqi(
  current: { usAqi: number; indiaAqi: number },
  scale: AqiScale
): number {
  return scale === 'india' ? current.indiaAqi : current.usAqi;
}

export function getAqiCategory(aqi: number, scale: AqiScale = 'us'): AqiCategoryMeta {
  if (scale === 'india') {
    if (aqi <= 50) {
      return {
        label: 'Good',
        shortLabel: 'Good',
        description: 'Minimal air quality impact for general and sensitive groups.',
        outdoorAdvice: 'Favorable conditions for walking, cycling, and outdoor exercise.',
        maskGuidance: 'No respiratory mask required.',
        colorHex: '#16A34A',
        textClass: 'text-emerald-700 dark:text-emerald-400',
        bgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
        borderClass: 'border-emerald-200 dark:border-emerald-800/70',
      };
    }
    if (aqi <= 100) {
      return {
        label: 'Satisfactory',
        shortLabel: 'Satisfactory',
        description: 'Acceptable air quality; minor breathing discomfort possible for very sensitive individuals.',
        outdoorAdvice: 'Normal outdoor activity is generally fine; prefer lower-traffic streets.',
        maskGuidance: 'Optional for pollution-sensitive individuals near busy roads.',
        colorHex: '#65A30D',
        textClass: 'text-lime-700 dark:text-lime-400',
        bgClass: 'bg-lime-50 dark:bg-lime-950/40',
        borderClass: 'border-lime-200 dark:border-lime-800/70',
      };
    }
    if (aqi <= 200) {
      return {
        label: 'Moderate',
        shortLabel: 'Moderate',
        description: 'May cause breathing discomfort for children, older adults, and sensitive groups.',
        outdoorAdvice: 'Shorten high-intensity outdoor workouts and avoid peak-traffic corridors.',
        maskGuidance: 'Consider a well-fitted N95/KF94 mask during extended commutes.',
        colorHex: '#CA8A04',
        textClass: 'text-amber-700 dark:text-amber-400',
        bgClass: 'bg-amber-50 dark:bg-amber-950/40',
        borderClass: 'border-amber-200 dark:border-amber-800/70',
      };
    }
    if (aqi <= 300) {
      return {
        label: 'Poor',
        shortLabel: 'Poor',
        description: 'Breathing discomfort likely on prolonged outdoor exposure.',
        outdoorAdvice: 'Move strenuous exercise indoors; keep windows closed during peak haze hours.',
        maskGuidance: 'Use a snug N95/FFP2 mask when outdoors.',
        colorHex: '#EA580C',
        textClass: 'text-orange-700 dark:text-orange-400',
        bgClass: 'bg-orange-50 dark:bg-orange-950/40',
        borderClass: 'border-orange-200 dark:border-orange-800/70',
      };
    }
    if (aqi <= 400) {
      return {
        label: 'Very Poor',
        shortLabel: 'Very Poor',
        description: 'Elevated particulate load that increases respiratory irritation on exposure.',
        outdoorAdvice: 'Avoid outdoor workouts; run indoor HEPA filtration and seal drafts.',
        maskGuidance: 'Wear a properly sealed N95/FFP2 respirator for essential outdoor travel.',
        colorHex: '#DC2626',
        textClass: 'text-red-700 dark:text-red-400',
        bgClass: 'bg-red-50 dark:bg-red-950/40',
        borderClass: 'border-red-200 dark:border-red-800/70',
      };
    }
    return {
      label: 'Severe',
      shortLabel: 'Severe',
      description: 'Heavy smog affecting healthy people and seriously impacting vulnerable groups.',
      outdoorAdvice: 'Stay indoors whenever possible; prioritize clean indoor air rooms.',
      maskGuidance: 'N95/FFP2 respirator strongly advised if stepping outside.',
      colorHex: '#881337',
      textClass: 'text-rose-800 dark:text-rose-300',
      bgClass: 'bg-rose-50 dark:bg-rose-950/50',
      borderClass: 'border-rose-300 dark:border-rose-800/80',
    };
  }

  // US EPA AQI Scale
  if (aqi <= 50) {
    return {
      label: 'Good',
      shortLabel: 'Good',
      description: 'Clean air posing little to no exposure risk.',
      outdoorAdvice: 'Great time to ventilate indoor rooms and enjoy outdoor exercise.',
      maskGuidance: 'No mask required.',
      colorHex: '#16A34A',
      textClass: 'text-emerald-700 dark:text-emerald-400',
      bgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
      borderClass: 'border-emerald-200 dark:border-emerald-800/70',
    };
  }
  if (aqi <= 100) {
    return {
      label: 'Moderate',
      shortLabel: 'Moderate',
      description: 'Acceptable air quality, though unusually sensitive individuals may feel mild irritation.',
      outdoorAdvice: 'Outdoor activity is generally safe; watch traffic hotspots during rush hour.',
      maskGuidance: 'Optional for sensitive individuals in heavy traffic.',
      colorHex: '#CA8A04',
      textClass: 'text-amber-700 dark:text-amber-400',
      bgClass: 'bg-amber-50 dark:bg-amber-950/40',
      borderClass: 'border-amber-200 dark:border-amber-800/70',
    };
  }
  if (aqi <= 150) {
    return {
      label: 'Unhealthy for Sensitive Groups',
      shortLabel: 'Sensitive Alert',
      description: 'Children, older adults, and sensitive groups should limit prolonged outdoor exertion.',
      outdoorAdvice: 'Choose lighter outdoor routines or shift intense workouts indoors.',
      maskGuidance: 'N95/KF94 mask helpful for sensitive individuals outdoors.',
      colorHex: '#EA580C',
      textClass: 'text-orange-700 dark:text-orange-400',
      bgClass: 'bg-orange-50 dark:bg-orange-950/40',
      borderClass: 'border-orange-200 dark:border-orange-800/70',
    };
  }
  if (aqi <= 200) {
    return {
      label: 'Unhealthy',
      shortLabel: 'Unhealthy',
      description: 'Everyone may experience increased respiratory irritation during extended outdoor exposure.',
      outdoorAdvice: 'Move exercise indoors, close outdoor-facing windows, and use filtration.',
      maskGuidance: 'Wear a well-fitted N95/FFP2 mask when commuting outside.',
      colorHex: '#DC2626',
      textClass: 'text-red-700 dark:text-red-400',
      bgClass: 'bg-red-50 dark:bg-red-950/40',
      borderClass: 'border-red-200 dark:border-red-800/70',
    };
  }
  if (aqi <= 300) {
    return {
      label: 'Very Unhealthy',
      shortLabel: 'Very Unhealthy',
      description: 'Heightened particulate concentration; avoid strenuous outdoor activity.',
      outdoorAdvice: 'Keep outdoor trips brief; maintain a clean-air room indoors.',
      maskGuidance: 'Snug N95/FFP2 mask strongly recommended for any outdoor exposure.',
      colorHex: '#7E22CE',
      textClass: 'text-purple-700 dark:text-purple-400',
      bgClass: 'bg-purple-50 dark:bg-purple-950/40',
      borderClass: 'border-purple-200 dark:border-purple-800/70',
    };
  }
  return {
    label: 'Hazardous',
    shortLabel: 'Hazardous',
    description: 'Severe pollution episode requiring strict exposure reduction for all residents.',
    outdoorAdvice: 'Avoid outdoor activity; seal gaps, avoid indoor smoke sources, and filter indoor air.',
    maskGuidance: 'Fitted N95/FFP2 respirator essential if stepping outdoors.',
    colorHex: '#881337',
    textClass: 'text-rose-800 dark:text-rose-300',
    bgClass: 'bg-rose-50 dark:bg-rose-950/50',
    borderClass: 'border-rose-300 dark:border-rose-800/80',
  };
}

export function interpretWeatherCode(code: number): string {
  const map: Record<number, string> = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog / Haze',
    48: 'Dense winter fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Light rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Light snow',
    80: 'Rain showers',
    95: 'Thunderstorm',
  };
  return map[code] ?? 'Urban haze / Mixed';
}

export function getBestForecastWindow(
  hourly: HourlyAqiPoint[],
  scale: AqiScale
): { label: string; aqi: number } | null {
  const forecast = hourly.filter((h) => h.isForecast).slice(0, 24);
  if (!forecast.length) return null;
  let best = forecast[0];
  for (const pt of forecast) {
    const curVal = scale === 'india' ? pt.indiaAqi : pt.usAqi;
    const bestVal = scale === 'india' ? best.indiaAqi : best.usAqi;
    if (curVal < bestVal) best = pt;
  }
  return {
    label: best.label,
    aqi: scale === 'india' ? best.indiaAqi : best.usAqi,
  };
}

/**
 * Transparent, clearly labeled Sample Demo Data used ONLY when live Open-Meteo endpoints fail or are offline.
 */
export function buildSampleDemoAirQuality(
  locationName = 'New Delhi, India',
  lat = 28.6139,
  lng = 77.209
): AirQualityData {
  const now = new Date();
  const hourly: HourlyAqiPoint[] = [];

  for (let offset = -24; offset <= 23; offset++) {
    const dt = new Date(now.getTime() + offset * 3600 * 1000);
    const hr = dt.getHours();
    // Typical winter diurnal curve: higher in early morning/late night due to thermal inversion, lower mid-afternoon
    const diurnalFactor = hr >= 12 && hr <= 16 ? 0.68 : hr >= 6 && hr <= 10 ? 1.15 : hr >= 20 || hr <= 4 ? 1.2 : 0.9;
    const pm25 = Math.round((88 * diurnalFactor + Math.sin(offset * 0.5) * 8) * 10) / 10;
    const pm10 = Math.round((152 * diurnalFactor + Math.cos(offset * 0.4) * 12) * 10) / 10;
    const usAqi = Math.min(350, Math.max(45, Math.round(pm25 * 1.68 + 18)));
    const indiaAqi = calculateIndiaNaqi(pm25, pm10);
    hourly.push({
      time: dt.toISOString(),
      label: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      usAqi,
      indiaAqi,
      pm25,
      pm10,
      no2: Math.round((36 * diurnalFactor) * 10) / 10,
      ozone: Math.round((hr >= 12 && hr <= 17 ? 52 : 24) * 10) / 10,
      temperature: Math.round((15 + (hr >= 11 && hr <= 16 ? 7 : hr <= 6 ? -3 : 2)) * 10) / 10,
      humidity: Math.round(hr >= 12 && hr <= 16 ? 48 : 74),
      windSpeed: Math.round((hr >= 12 && hr <= 16 ? 10.5 : 4.2) * 10) / 10,
      isForecast: offset > 0,
    });
  }

  const currentPt = hourly[24] ?? hourly[0];

  return {
    locationName,
    lat,
    lng,
    isDemo: true,
    source: 'Sample Demo Data (Live API unavailable)',
    updatedAt: now.toISOString(),
    current: {
      usAqi: currentPt.usAqi,
      indiaAqi: currentPt.indiaAqi,
      pm25: currentPt.pm25,
      pm10: currentPt.pm10,
      no2: currentPt.no2,
      ozone: currentPt.ozone,
      so2: 14.2,
      co: 890,
      temperature: currentPt.temperature,
      apparentTemperature: currentPt.temperature - 1.2,
      humidity: currentPt.humidity,
      windSpeed: currentPt.windSpeed,
      weatherCode: 45,
      weatherLabel: 'Winter Haze (Sample)',
    },
    hourly,
  };
}

export const REPORT_CATEGORY_META: Record<
  ReportCategory,
  { label: string; color: string; shortCode: string }
> = {
  garbage_burning: { label: 'Garbage Burning', color: '#DC2626', shortCode: 'GB' },
  construction_dust: { label: 'Construction Dust', color: '#D97706', shortCode: 'CD' },
  industrial_smoke: { label: 'Industrial Smoke', color: '#7E22CE', shortCode: 'IS' },
  heavy_traffic: { label: 'Heavy Traffic Pollution', color: '#EA580C', shortCode: 'HT' },
  other: { label: 'Other Pollution Source', color: '#059669', shortCode: 'OT' },
};

export const REPORT_STATUS_META: Record<
  ReportStatus,
  { label: string; className: string }
> = {
  reported: {
    label: 'Reported',
    className: 'text-amber-700 dark:text-amber-400',
  },
  under_review: {
    label: 'Under Review',
    className: 'text-sky-700 dark:text-sky-400',
  },
  verified: {
    label: 'Verified',
    className: 'text-emerald-700 dark:text-emerald-400',
  },
  resolved: {
    label: 'Resolved',
    className: 'text-neutral-600 dark:text-neutral-400',
  },
};

/**
 * Transparent emission factors cited from UK DEFRA / US EPA / India CEA greenhouse gas conversion tables.
 * Units: kg CO2e per passenger-km.
 */
export const EMISSION_FACTORS_KG_PER_KM = {
  petrol_car_solo: {
    label: 'Solo Petrol Car',
    kgPerKm: 0.171,
    source: 'UK DESNZ / DEFRA 2024 average petrol passenger car',
  },
  two_wheeler: {
    label: 'Petrol Scooter / Motorcycle',
    kgPerKm: 0.083,
    source: 'India GHG Program / DEFRA small-displacement two-wheeler',
  },
  carpool_3: {
    label: 'Carpool (3 occupants)',
    kgPerKm: 0.057,
    source: 'Average petrol car emissions divided across 3 riders',
  },
  city_bus: {
    label: 'Urban Public Bus',
    kgPerKm: 0.068,
    source: 'DEFRA / IEA urban bus per passenger-km average',
  },
  metro_rail: {
    label: 'Electric Metro / Urban Rail',
    kgPerKm: 0.035,
    source: 'Urban electric metro per passenger-km (grid-weighted estimate)',
  },
  cycling_walking: {
    label: 'Walking / Cycling',
    kgPerKm: 0.0,
    source: 'Zero tailpipe emissions',
  },
} as const;

export const IDLING_CO2_KG_PER_MIN = 0.058; // ~0.025 L petrol/min * 2.31 kg CO2/L (US EPA / Natural Resources Canada)
export const GRID_CO2_KG_PER_KWH = 0.71; // India CEA CO2 Baseline Database (approx. 0.71 kg CO2/kWh)

export const SAMPLE_COMMUNITY_REPORTS: CommunityReport[] = [
  {
    id: 'sample-report-1',
    category: 'construction_dust',
    title: 'Uncovered rubble and dry demolition near Ring Road overpass',
    description:
      'Active earthmoving without water sprinkling or dust netting is generating visible PM10 dust plumes drifting toward nearby residences.',
    locationLabel: 'South Extension, New Delhi',
    lat: 28.5695,
    lng: 77.2218,
    photoUrl: '',
    status: 'verified',
    confirmationsCount: 14,
    flaggedCount: 0,
    reporterAlias: 'Aarav M.',
    reporterUid: 'sample-user-1',
    createdAtIso: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    isSample: true,
  },
  {
    id: 'sample-report-2',
    category: 'garbage_burning',
    title: 'Evening dry-leaf and plastic waste burning along park perimeter',
    description:
      'Thick acrid smoke reported near the service lane after sunset. Local residents advised to keep ground-floor windows shut.',
    locationLabel: 'Mayur Vihar Phase 1, New Delhi',
    lat: 28.6092,
    lng: 77.2945,
    photoUrl: '',
    status: 'under_review',
    confirmationsCount: 9,
    flaggedCount: 0,
    reporterAlias: 'Priya S.',
    reporterUid: 'sample-user-2',
    createdAtIso: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
    isSample: true,
  },
  {
    id: 'sample-report-3',
    category: 'heavy_traffic',
    title: 'Severe peak-hour idling bottleneck at ITO intersection',
    description:
      'Signal congestion causing 15+ minute vehicle idling queues and dense exhaust haze across pedestrian crossings.',
    locationLabel: 'ITO Crossing, New Delhi',
    lat: 28.6289,
    lng: 77.2414,
    photoUrl: '',
    status: 'reported',
    confirmationsCount: 21,
    flaggedCount: 0,
    reporterAlias: 'Rohan K.',
    reporterUid: 'sample-user-3',
    createdAtIso: new Date(Date.now() - 11 * 3600 * 1000).toISOString(),
    isSample: true,
  },
  {
    id: 'sample-report-4',
    category: 'industrial_smoke',
    title: 'Dark chimney plume observed from industrial estate boundary',
    description:
      'Persistent dark exhaust visible drifting eastwards during low-wind morning hours.',
    locationLabel: 'Okhla Industrial Area Phase II',
    lat: 28.5355,
    lng: 77.2732,
    photoUrl: '',
    status: 'verified',
    confirmationsCount: 17,
    flaggedCount: 0,
    reporterAlias: 'Meera D.',
    reporterUid: 'sample-user-4',
    createdAtIso: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
    isSample: true,
  },
];
