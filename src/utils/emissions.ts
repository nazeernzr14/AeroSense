export type CommuteMode =
  | 'solo_car'
  | 'two_wheeler'
  | 'carpool_3'
  | 'city_bus'
  | 'metro_rail'
  | 'cycling'
  | 'walking';

export interface EmissionFactor {
  mode: CommuteMode;
  label: string;
  gramsCo2PerKm: number;
  sourceNote: string;
}

/**
 * Transparent standard lifecycle/tailpipe emission factors (passenger-km):
 * - UK DEFRA / DESNZ Conversion Factors & IEA Urban Transport Benchmarks
 * - Tailpipe & grid-averaged operational figures; clearly disclosed in UI.
 */
export const COMMUTE_EMISSION_FACTORS: Record<CommuteMode, EmissionFactor> = {
  solo_car: {
    mode: 'solo_car',
    label: 'Solo Petrol Car',
    gramsCo2PerKm: 170,
    sourceNote: 'Average medium petrol passenger car (UK DESNZ / EEA benchmark ~170 g CO₂/km)',
  },
  two_wheeler: {
    mode: 'two_wheeler',
    label: 'Petrol Two-Wheeler',
    gramsCo2PerKm: 72,
    sourceNote: 'Average commuter motorcycle/scooter (~72 g CO₂/km)',
  },
  city_bus: {
    mode: 'city_bus',
    label: 'Public City Bus',
    gramsCo2PerKm: 68,
    sourceNote: 'Urban bus average occupancy (~68 g CO₂/passenger-km, IEA)',
  },
  carpool_3: {
    mode: 'carpool_3',
    label: 'Carpool (3 Riders)',
    gramsCo2PerKm: 57,
    sourceNote: 'Medium petrol car split equally across 3 riders (~57 g CO₂/passenger-km)',
  },
  metro_rail: {
    mode: 'metro_rail',
    label: 'Urban Metro / Rail',
    gramsCo2PerKm: 35,
    sourceNote: 'Electric urban metro/suburban rail (~35 g CO₂/passenger-km, grid-averaged)',
  },
  cycling: {
    mode: 'cycling',
    label: 'Cycling (Low-AQI Routes)',
    gramsCo2PerKm: 0,
    sourceNote: 'Zero direct tailpipe emissions (best practiced when AQI ≤ 100)',
  },
  walking: {
    mode: 'walking',
    label: 'Walking (Low-AQI Routes)',
    gramsCo2PerKm: 0,
    sourceNote: 'Zero direct tailpipe emissions (best practiced when AQI ≤ 100)',
  },
};

// Natural Resources Canada / US DOE standard estimate: ~0.025 L petrol per minute of idling (~58g CO2/min)
export const IDLING_GRAMS_CO2_PER_MIN = 58;
export const IDLING_LITERS_PER_MIN = 0.025;

// India Central Electricity Authority (CEA) weighted grid average ~0.71 kg CO2 / kWh
export const GRID_KG_CO2_PER_KWH = 0.71;

export interface ImpactInputs {
  dailyRoundTripKm: number;
  commuteDaysPerWeek: number;
  currentMode: CommuteMode;
  targetMode: CommuteMode;
  idlingMinutesSavedPerDay: number;
  dailyKwhSaved: number;
}

export interface ImpactResults {
  currentAnnualCommuteKg: number;
  targetAnnualCommuteKg: number;
  annualCommuteSavedKg: number;
  annualIdlingSavedKg: number;
  annualIdlingFuelLiters: number;
  annualEnergySavedKg: number;
  totalAnnualCo2SavedKg: number;
  weeklyCo2SavedKg: number;
}

export function calculateTransparentImpact(inputs: ImpactInputs): ImpactResults {
  const weeksPerYear = 50; // conservative 50 active commuting weeks/year
  const annualKm = Math.max(0, inputs.dailyRoundTripKm) * Math.max(0, inputs.commuteDaysPerWeek) * weeksPerYear;
  const currentFactor = COMMUTE_EMISSION_FACTORS[inputs.currentMode].gramsCo2PerKm;
  const targetFactor = COMMUTE_EMISSION_FACTORS[inputs.targetMode].gramsCo2PerKm;

  const currentAnnualCommuteKg = (annualKm * currentFactor) / 1000;
  const targetAnnualCommuteKg = (annualKm * targetFactor) / 1000;
  const annualCommuteSavedKg = Math.max(0, currentAnnualCommuteKg - targetAnnualCommuteKg);

  const activeDaysPerYear = Math.max(0, inputs.commuteDaysPerWeek) * weeksPerYear;
  const annualIdlingMinutes = Math.max(0, inputs.idlingMinutesSavedPerDay) * activeDaysPerYear;
  const annualIdlingSavedKg = (annualIdlingMinutes * IDLING_GRAMS_CO2_PER_MIN) / 1000;
  const annualIdlingFuelLiters = annualIdlingMinutes * IDLING_LITERS_PER_MIN;

  const annualEnergySavedKg = Math.max(0, inputs.dailyKwhSaved) * 365 * GRID_KG_CO2_PER_KWH;
  const totalAnnualCo2SavedKg = annualCommuteSavedKg + annualIdlingSavedKg + annualEnergySavedKg;

  return {
    currentAnnualCommuteKg: Math.round(currentAnnualCommuteKg),
    targetAnnualCommuteKg: Math.round(targetAnnualCommuteKg),
    annualCommuteSavedKg: Math.round(annualCommuteSavedKg),
    annualIdlingSavedKg: Math.round(annualIdlingSavedKg),
    annualIdlingFuelLiters: Number(annualIdlingFuelLiters.toFixed(1)),
    annualEnergySavedKg: Math.round(annualEnergySavedKg),
    totalAnnualCo2SavedKg: Math.round(totalAnnualCo2SavedKg),
    weeklyCo2SavedKg: Number((totalAnnualCo2SavedKg / 52).toFixed(1)),
  };
}
