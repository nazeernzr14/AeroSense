export type AqiScale = 'us' | 'india';
export type ThemeMode = 'light' | 'dark';
export type AgeGroup = 'under_18' | '18_34' | '35_54' | '55_64' | '65_plus';
export type FamilyGroup = 'children' | 'adults' | 'older_adults' | 'sensitive';
export type IndoorBudgetTier = 'free' | 'under_500' | '500_2000' | 'above_2000';
export type ReportCategory =
  | 'garbage_burning'
  | 'construction_dust'
  | 'industrial_smoke'
  | 'heavy_traffic'
  | 'other';
export type ReportStatus = 'reported' | 'under_review' | 'verified' | 'resolved';

export type DashboardView =
  | 'overview'
  | 'air-quality'
  | 'ai-assistant'
  | 'daily-planner'
  | 'indoor-hacks'
  | 'eco-alternatives'
  | 'community-reports'
  | 'family-protection'
  | 'profile'
  | 'settings';

export interface NotificationSettings {
  severeAqiThreshold: number;
  dailyUpdates: boolean;
  plannerReminders: boolean;
  communityUpdates: boolean;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  locationName: string;
  lat: number;
  lng: number;
  ageGroup: AgeGroup;
  lifestyle: string;
  outdoorActivityMinutes: number;
  familyGroups: FamilyGroup[];
  aqiScale: AqiScale;
  theme: ThemeMode;
  notifications: NotificationSettings;
}

export interface LocationOption {
  name: string;
  region?: string;
  country?: string;
  lat: number;
  lng: number;
}

export interface HourlyAqiPoint {
  time: string;
  label: string;
  usAqi: number;
  indiaAqi: number;
  pm25: number;
  pm10: number;
  no2: number;
  ozone: number;
  temperature: number;
  humidity: number;
  windSpeed: number;
  isForecast: boolean;
}

export interface AirQualityData {
  locationName: string;
  lat: number;
  lng: number;
  isDemo: boolean;
  source: string;
  updatedAt: string;
  current: {
    usAqi: number;
    indiaAqi: number;
    pm25: number;
    pm10: number;
    no2: number;
    ozone: number;
    so2: number;
    co: number;
    temperature: number;
    apparentTemperature: number;
    humidity: number;
    windSpeed: number;
    weatherCode: number;
    weatherLabel: string;
  };
  hourly: HourlyAqiPoint[];
}

export interface PlanInputs {
  wakeUpTime: string;
  workSchedule: string;
  exercisePreference: string;
  outdoorMinutes: number;
  travelPreference: string;
  routineNotes: string;
}

export interface PlanItem {
  id: string;
  time: string;
  activity: string;
  reasoning: string;
  alternative: string;
  exposureConsideration: string;
  aqiWindow: string;
  completed?: boolean;
}

export interface DailyPlan {
  id?: string;
  dateKey: string;
  locationName: string;
  aqiAtGeneration: number;
  inputs: PlanInputs;
  summary: string;
  items: PlanItem[];
  updatedAtIso?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  aqiContext: string;
  createdAtIso: string;
}

export interface CommunityReport {
  id: string;
  category: ReportCategory;
  title: string;
  description: string;
  locationLabel: string;
  lat: number;
  lng: number;
  photoUrl: string;
  status: ReportStatus;
  confirmationsCount: number;
  flaggedCount: number;
  reporterAlias: string;
  reporterUid: string;
  createdAtIso: string;
  isSample?: boolean;
}

export interface IndoorHackSuggestion {
  title: string;
  budgetTier: IndoorBudgetTier;
  estimatedCostInr: string;
  actionSteps: string;
  expectedBenefit: string;
  limitations: string;
  ventilationRelevance: string;
}

export interface DailyAdviceResponse {
  headline: string;
  summary: string;
  bestOutdoorWindow: string;
  topActions: {
    title: string;
    why: string;
  }[];
  dataNote: string;
}

export interface AlertItem {
  id: string;
  type: 'severe_aqi' | 'daily_update' | 'planner' | 'community';
  severity: 'high' | 'medium' | 'info';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}
