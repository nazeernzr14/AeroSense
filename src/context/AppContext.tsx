import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  clampString,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type {
  AirQualityData,
  AlertItem,
  AqiScale,
  ChatMessage,
  CommunityReport,
  DailyAdviceResponse,
  DailyPlan,
  DashboardView,
  LocationOption,
  PlanInputs,
  PlanItem,
  ReportCategory,
  ReportStatus,
  ThemeMode,
  UserProfile,
} from '../types';
import {
  buildSampleDemoAirQuality,
  getAqiCategory,
  getDisplayAqi,
  SAMPLE_COMMUNITY_REPORTS,
} from '../utils/aqi';

const DEFAULT_LOCATION: LocationOption = {
  name: 'New Delhi, India',
  lat: 28.6139,
  lng: 77.209,
};

const DEFAULT_PROFILE: UserProfile = {
  uid: 'guest',
  name: 'Guest Explorer',
  email: '',
  locationName: DEFAULT_LOCATION.name,
  lat: DEFAULT_LOCATION.lat,
  lng: DEFAULT_LOCATION.lng,
  ageGroup: '18_34',
  lifestyle: 'Urban commuter and fitness enthusiast',
  outdoorActivityMinutes: 45,
  familyGroups: ['adults'],
  aqiScale: 'us',
  theme: 'light',
  notifications: {
    severeAqiThreshold: 150,
    dailyUpdates: true,
    plannerReminders: true,
    communityUpdates: true,
  },
};

const DEFAULT_PLAN_INPUTS: PlanInputs = {
  wakeUpTime: '07:00',
  workSchedule: '09:30 to 17:30',
  exercisePreference: 'Morning jog or home mobility workout',
  outdoorMinutes: 45,
  travelPreference: 'Metro rail + short walk',
  routineNotes: 'Prefer avoiding heavy traffic intersections during commute.',
};

interface AppContextValue {
  // Navigation & Theme
  surface: 'landing' | 'dashboard';
  setSurface: (s: 'landing' | 'dashboard') => void;
  activeView: DashboardView;
  setActiveView: (v: DashboardView) => void;
  navigateToDashboard: (view?: DashboardView) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;

  // Auth & Profile
  user: User | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  profile: UserProfile;
  isGuest: boolean;
  isAdmin: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  onboardingRequired: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  saveProfile: (updates: Partial<UserProfile>) => Promise<void>;

  // Live Air Quality & Location
  aqiData: AirQualityData | null;
  aqiLoading: boolean;
  aqiError: string | null;
  aqiScale: AqiScale;
  setAqiScale: (scale: AqiScale) => void;
  refreshAirQuality: (loc?: LocationOption) => Promise<void>;
  requestGeolocation: () => Promise<void>;
  geoLoading: boolean;
  geoError: string | null;

  // Daily Advice
  dailyAdvice: DailyAdviceResponse | null;
  dailyAdviceLoading: boolean;
  refreshDailyAdvice: () => Promise<void>;

  // Daily Planner
  dailyPlan: DailyPlan | null;
  planInputs: PlanInputs;
  setPlanInputs: React.Dispatch<React.SetStateAction<PlanInputs>>;
  planLoading: boolean;
  planError: string | null;
  generateDailyPlan: (inputs?: PlanInputs) => Promise<void>;
  updatePlanItems: (items: PlanItem[]) => Promise<void>;

  // AI Chat
  chatMessages: ChatMessage[];
  chatLoading: boolean;
  chatError: string | null;
  sendChatMessage: (text: string) => Promise<void>;
  clearChatHistory: () => Promise<void>;

  // Community Reports
  reports: CommunityReport[];
  reportsLoading: boolean;
  submitReport: (payload: {
    category: ReportCategory;
    title: string;
    description: string;
    locationLabel: string;
    lat: number;
    lng: number;
    photoUrl: string;
  }) => Promise<void>;
  confirmReport: (report: CommunityReport) => Promise<void>;
  flagReport: (report: CommunityReport) => Promise<void>;
  updateReportStatus: (report: CommunityReport, status: ReportStatus) => Promise<void>;
  deleteReport: (report: CommunityReport) => Promise<void>;

  // Alerts & Toast
  alerts: AlertItem[];
  unreadAlertsCount: number;
  markAllAlertsRead: () => void;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;

  // Runtime config
  mapsApiKey: string;
  mapsQuotaExceeded: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [surface, setSurface] = useState<'landing' | 'dashboard'>('landing');
  const [activeView, setActiveView] = useState<DashboardView>('overview');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('breathewise_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('breathewise_guest_profile');
      if (saved) return { ...DEFAULT_PROFILE, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_PROFILE;
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [onboardingRequired, setOnboardingRequired] = useState(false);

  const [aqiData, setAqiData] = useState<AirQualityData | null>(null);
  const [aqiLoading, setAqiLoading] = useState(true);
  const [aqiError, setAqiError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [dailyAdvice, setDailyAdvice] = useState<DailyAdviceResponse | null>(null);
  const [dailyAdviceLoading, setDailyAdviceLoading] = useState(false);

  const [dailyPlan, setDailyPlan] = useState<DailyPlan | null>(null);
  const [planInputs, setPlanInputs] = useState<PlanInputs>(DEFAULT_PLAN_INPUTS);
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [firestoreReports, setFirestoreReports] = useState<CommunityReport[]>([]);
  const [reportsLoading, setReportsLoading] = useState(true);

  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const alertedKeysRef = useRef<Set<string>>(new Set());

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );
  const toastTimerRef = useRef<number | null>(null);

  const [mapsApiKey, setMapsApiKey] = useState<string>(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  );
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const isGuest = !user;
  const isAdmin = Boolean(user?.email === 'nazeernzr14@gmail.com' && user?.emailVerified);
  const aqiScale = profile.aqiScale;

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ message, type });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
    },
    []
  );

  // Listen for Google Maps Platform quota events
  useEffect(() => {
    const handler = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  // Load runtime server config (fallback for Maps key if injected server-side)
  useEffect(() => {
    fetch('/api/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg?.mapsApiKey && !mapsApiKey) {
          setMapsApiKey(cfg.mapsApiKey);
        }
      })
      .catch(() => {
        // non-blocking
      });
  }, [mapsApiKey]);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('breathewise_theme', theme);
  }, [theme]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setTheme(mode);
    setProfile((prev) => ({ ...prev, theme: mode }));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      setProfile((p) => ({ ...p, theme: next }));
      return next;
    });
  }, []);

  // Live Air Quality fetch
  const refreshAirQuality = useCallback(
    async (loc?: LocationOption) => {
      const target = loc || {
        name: profile.locationName,
        lat: profile.lat,
        lng: profile.lng,
      };
      setAqiLoading(true);
      setAqiError(null);
      try {
        const params = new URLSearchParams({
          lat: String(target.lat),
          lng: String(target.lng),
          name: target.name,
        });
        const resp = await fetch(`/api/air-quality?${params.toString()}`);
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status}`);
        }
        const data: AirQualityData = await resp.json();
        setAqiData(data);
      } catch (err) {
        console.warn('Live AQI API unavailable, activating labeled Demo Mode:', err);
        setAqiError('Live air quality API is currently unreachable. Showing clearly labeled Sample Demo Data.');
        setAqiData(buildSampleDemoAirQuality(target.name, target.lat, target.lng));
      } finally {
        setAqiLoading(false);
      }
    },
    [profile.lat, profile.lng, profile.locationName]
  );

  // Initial air quality load
  useEffect(() => {
    void refreshAirQuality({
      name: profile.locationName,
      lat: profile.lat,
      lng: profile.lng,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Firebase Auth listener & profile hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        setOnboardingRequired(false);
        return;
      }

      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data() as Partial<UserProfile>;
          const hydrated: UserProfile = {
            ...DEFAULT_PROFILE,
            ...data,
            uid: firebaseUser.uid,
            email: data.email || firebaseUser.email || '',
            name: data.name || firebaseUser.displayName || 'BreatheWise User',
          };
          setProfile(hydrated);
          if (hydrated.theme === 'dark' || hydrated.theme === 'light') {
            setTheme(hydrated.theme);
          }
          setOnboardingRequired(false);
          void refreshAirQuality({
            name: hydrated.locationName,
            lat: hydrated.lat,
            lng: hydrated.lng,
          });
        } else {
          // Brand new signed-in user: create initial profile and open onboarding modal
          const newProfile: UserProfile = {
            ...DEFAULT_PROFILE,
            uid: firebaseUser.uid,
            name: clampString(firebaseUser.displayName || 'BreatheWise Member', 100),
            email: clampString(firebaseUser.email || 'user@example.com', 200),
            locationName: clampString(profile.locationName || DEFAULT_LOCATION.name, 120),
            lat: profile.lat || DEFAULT_LOCATION.lat,
            lng: profile.lng || DEFAULT_LOCATION.lng,
            theme,
          };
          try {
            await setDoc(userRef, {
              ...newProfile,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (writeErr) {
            handleFirestoreError(writeErr, OperationType.CREATE, `users/${firebaseUser.uid}`);
          }
          setProfile(newProfile);
          setOnboardingRequired(true);
          setAuthModalOpen(true);
        }
      } catch (err) {
        console.error('Error hydrating profile:', err);
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Firestore real-time listener for user's daily plan & chat messages (when authenticated)
  useEffect(() => {
    if (!authReady || !user) return;
    const todayKey = getTodayKey();
    const planRef = doc(db, 'users', user.uid, 'plans', todayKey);

    const unsubPlan = onSnapshot(
      planRef,
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setDailyPlan({
            id: snap.id,
            dateKey: d.dateKey,
            locationName: d.locationName,
            aqiAtGeneration: d.aqiAtGeneration,
            inputs: d.inputs,
            summary: d.summary,
            items: d.items || [],
            updatedAtIso: d.updatedAt?.toDate ? d.updatedAt.toDate().toISOString() : undefined,
          });
          if (d.inputs) setPlanInputs(d.inputs);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}/plans/${todayKey}`);
      }
    );

    const chatQ = query(
      collection(db, 'users', user.uid, 'chat_messages'),
      where('uid', '==', user.uid)
    );
    const unsubChat = onSnapshot(
      chatQ,
      (snap) => {
        const msgs: ChatMessage[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              role: data.role as 'user' | 'assistant',
              content: data.content,
              aqiContext: data.aqiContext || '',
              createdAtIso: data.createdAt?.toDate
                ? data.createdAt.toDate().toISOString()
                : new Date().toISOString(),
            };
          })
          .sort((a, b) => a.createdAtIso.localeCompare(b.createdAtIso));
        setChatMessages(msgs);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/chat_messages`);
      }
    );

    return () => {
      unsubPlan();
      unsubChat();
    };
  }, [authReady, user]);

  // Firestore real-time listener for public Community Reports
  useEffect(() => {
    setReportsLoading(true);
    const reportsQ = query(
      collection(db, 'community_reports'),
      where('status', 'in', ['reported', 'under_review', 'verified', 'resolved'])
    );
    const unsub = onSnapshot(
      reportsQ,
      (snap) => {
        const loaded: CommunityReport[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              category: data.category as ReportCategory,
              title: data.title,
              description: data.description,
              locationLabel: data.locationLabel,
              lat: Number(data.lat),
              lng: Number(data.lng),
              photoUrl: data.photoUrl || '',
              status: data.status as ReportStatus,
              confirmationsCount: Number(data.confirmationsCount ?? 1),
              flaggedCount: Number(data.flaggedCount ?? 0),
              reporterAlias: data.reporterAlias || 'Community Member',
              reporterUid: data.reporterUid || '',
              createdAtIso: data.createdAt?.toDate
                ? data.createdAt.toDate().toISOString()
                : new Date().toISOString(),
            };
          })
          .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
        setFirestoreReports(loaded);
        setReportsLoading(false);
      },
      (err) => {
        console.error('Community reports listener error:', err);
        setReportsLoading(false);
      }
    );
    return () => unsub();
  }, []);

  // Merge live Firestore reports with clearly tagged sample reports when collection is empty
  const reports: CommunityReport[] =
    firestoreReports.length > 0 ? firestoreReports : SAMPLE_COMMUNITY_REPORTS;

  // Non-repetitive Alert Engine
  useEffect(() => {
    if (!aqiData) return;
    const displayAqi = getDisplayAqi(aqiData.current, aqiScale);
    const cat = getAqiCategory(displayAqi, aqiScale);
    const nextAlerts: AlertItem[] = [];

    if (displayAqi >= profile.notifications.severeAqiThreshold) {
      const key = `severe-${aqiData.locationName}-${Math.floor(displayAqi / 25)}`;
      if (!alertedKeysRef.current.has(key)) {
        alertedKeysRef.current.add(key);
        nextAlerts.push({
          id: key,
          type: 'severe_aqi',
          severity: 'high',
          title: `${cat.label} Air Quality Alert (${displayAqi})`,
          message: `Current ${aqiScale === 'india' ? 'India NAQI' : 'US AQI'} in ${aqiData.locationName} is ${displayAqi} (PM2.5: ${aqiData.current.pm25} µg/m³). ${cat.outdoorAdvice}`,
          timestamp: new Date().toISOString(),
          read: false,
        });
      }
    }

    if (profile.notifications.dailyUpdates) {
      const dailyKey = `daily-${getTodayKey()}-${aqiData.locationName}`;
      if (!alertedKeysRef.current.has(dailyKey)) {
        alertedKeysRef.current.add(dailyKey);
        nextAlerts.push({
          id: dailyKey,
          type: 'daily_update',
          severity: 'info',
          title: `Daily Air Quality Update — ${aqiData.locationName}`,
          message: `${cat.label} (${displayAqi}) · ${aqiData.current.temperature}°C, ${aqiData.current.weatherLabel}, Wind ${aqiData.current.windSpeed} km/h.`,
          timestamp: new Date().toISOString(),
          read: false,
        });
      }
    }

    if (profile.notifications.communityUpdates && firestoreReports.length > 0) {
      const latest = firestoreReports[0];
      const commKey = `comm-${latest.id}`;
      if (!alertedKeysRef.current.has(commKey)) {
        alertedKeysRef.current.add(commKey);
        nextAlerts.push({
          id: commKey,
          type: 'community',
          severity: 'medium',
          title: `New Community Report: ${latest.title}`,
          message: `Reported near ${latest.locationLabel} by ${latest.reporterAlias}.`,
          timestamp: latest.createdAtIso,
          read: false,
        });
      }
    }

    if (nextAlerts.length > 0) {
      setAlerts((prev) => [...nextAlerts, ...prev].slice(0, 15));
    }
  }, [aqiData, aqiScale, profile.notifications, firestoreReports]);

  const markAllAlertsRead = useCallback(() => {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  }, []);

  const unreadAlertsCount = alerts.filter((a) => !a.read).length;

  // Sign in with Google
  const signInWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google', 'success');
    } catch (err: any) {
      const msg =
        err?.code === 'auth/popup-closed-by-user'
          ? 'Sign-in popup was closed before completing.'
          : err?.message || 'Unable to sign in with Google.';
      setAuthError(msg);
      showToast(msg, 'error');
    } finally {
      setAuthLoading(false);
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      setProfile(DEFAULT_PROFILE);
      setDailyPlan(null);
      setChatMessages([]);
      showToast('Signed out successfully', 'info');
    } catch (err: any) {
      showToast(err?.message || 'Sign-out failed', 'error');
    }
  }, [showToast]);

  const saveProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      const merged: UserProfile = {
        ...profile,
        ...updates,
        name: clampString(updates.name ?? profile.name, 100) || 'BreatheWise User',
        locationName: clampString(updates.locationName ?? profile.locationName, 120) || DEFAULT_LOCATION.name,
        lifestyle: clampString(updates.lifestyle ?? profile.lifestyle, 200),
        outdoorActivityMinutes: Math.max(0, Math.min(720, Number(updates.outdoorActivityMinutes ?? profile.outdoorActivityMinutes))),
      };

      const locationChanged =
        merged.lat !== profile.lat ||
        merged.lng !== profile.lng ||
        merged.locationName !== profile.locationName;

      setProfile(merged);
      if (updates.theme) setTheme(updates.theme);

      if (user) {
        const userRef = doc(db, 'users', user.uid);
        try {
          await updateDoc(userRef, {
            name: merged.name,
            locationName: merged.locationName,
            lat: merged.lat,
            lng: merged.lng,
            ageGroup: merged.ageGroup,
            lifestyle: merged.lifestyle,
            outdoorActivityMinutes: merged.outdoorActivityMinutes,
            familyGroups: merged.familyGroups,
            aqiScale: merged.aqiScale,
            theme: merged.theme,
            notifications: merged.notifications,
            updatedAt: serverTimestamp(),
          });
          setOnboardingRequired(false);
          showToast('Profile preferences saved', 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
        }
      } else {
        localStorage.setItem('breathewise_guest_profile', JSON.stringify(merged));
        showToast('Preferences updated for this session', 'success');
      }

      if (locationChanged) {
        void refreshAirQuality({
          name: merged.locationName,
          lat: merged.lat,
          lng: merged.lng,
        });
      }
    },
    [profile, user, showToast, refreshAirQuality]
  );

  const setAqiScale = useCallback(
    (scale: AqiScale) => {
      void saveProfile({ aqiScale: scale });
    },
    [saveProfile]
  );

  const requestGeolocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Math.round(pos.coords.latitude * 10000) / 10000;
        const lng = Math.round(pos.coords.longitude * 10000) / 10000;
        let name = `Current Location (${lat.toFixed(2)}, ${lng.toFixed(2)})`;
        try {
          const rev = await fetch(`/api/reverse-geocode?lat=${lat}&lng=${lng}`);
          if (rev.ok) {
            const j = await rev.json();
            if (j.name) name = j.name;
          }
        } catch {
          // fallback name already set
        }
        setProfile((prev) => ({ ...prev, locationName: name, lat, lng }));
        await refreshAirQuality({ name, lat, lng });
        setGeoLoading(false);
        showToast(`Location updated to ${name}`, 'success');
      },
      (err) => {
        const msg =
          err.code === 1
            ? 'Location permission denied. You can search any city manually.'
            : 'Unable to detect GPS location right now.';
        setGeoError(msg);
        setGeoLoading(false);
        showToast(msg, 'info');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }, [refreshAirQuality, showToast]);

  // Daily Advice
  const refreshDailyAdvice = useCallback(async () => {
    if (!aqiData) return;
    setDailyAdviceLoading(true);
    try {
      const resp = await fetch('/api/ai/daily-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aqiData, profile }),
      });
      if (!resp.ok) throw new Error('Could not generate daily advice');
      const data: DailyAdviceResponse = await resp.json();
      setDailyAdvice(data);
    } catch (err) {
      console.warn('Daily advice request failed:', err);
    } finally {
      setDailyAdviceLoading(false);
    }
  }, [aqiData, profile]);

  // Generate AI Smart Daily Plan
  const generateDailyPlan = useCallback(
    async (customInputs?: PlanInputs) => {
      const effectiveInputs = customInputs || planInputs;
      setPlanLoading(true);
      setPlanError(null);
      try {
        const resp = await fetch('/api/ai/planner', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            inputs: effectiveInputs,
            aqiData,
            profile,
          }),
        });
        const json = await resp.json();
        if (!resp.ok) {
          throw new Error(json.error || 'Failed to generate daily plan.');
        }

        const dateKey = getTodayKey();
        const aqiVal = aqiData ? getDisplayAqi(aqiData.current, aqiScale) : 0;
        const newPlan: DailyPlan = {
          dateKey,
          locationName: aqiData?.locationName || profile.locationName,
          aqiAtGeneration: aqiVal,
          inputs: effectiveInputs,
          summary: json.summary || '',
          items: json.items || [],
          updatedAtIso: new Date().toISOString(),
        };

        setDailyPlan(newPlan);

        if (user) {
          const planRef = doc(db, 'users', user.uid, 'plans', dateKey);
          const existingSnap = await getDoc(planRef);
          const sanitizedInputs: PlanInputs = {
            wakeUpTime: clampString(effectiveInputs.wakeUpTime, 20),
            workSchedule: clampString(effectiveInputs.workSchedule, 120),
            exercisePreference: clampString(effectiveInputs.exercisePreference, 100),
            outdoorMinutes: Math.max(0, Math.min(720, Number(effectiveInputs.outdoorMinutes))),
            travelPreference: clampString(effectiveInputs.travelPreference, 100),
            routineNotes: clampString(effectiveInputs.routineNotes, 400),
          };
          const payload = {
            uid: user.uid,
            dateKey,
            locationName: clampString(newPlan.locationName, 120),
            aqiAtGeneration: Math.max(0, Math.min(1000, Number(aqiVal))),
            inputs: sanitizedInputs,
            summary: clampString(newPlan.summary, 1200),
            items: newPlan.items.slice(0, 16),
            updatedAt: serverTimestamp(),
          };

          try {
            if (existingSnap.exists()) {
              await updateDoc(planRef, {
                locationName: payload.locationName,
                aqiAtGeneration: payload.aqiAtGeneration,
                inputs: payload.inputs,
                summary: payload.summary,
                items: payload.items,
                updatedAt: serverTimestamp(),
              });
            } else {
              await setDoc(planRef, {
                ...payload,
                createdAt: serverTimestamp(),
              });
            }
          } catch (fsErr) {
            handleFirestoreError(fsErr, OperationType.WRITE, `users/${user.uid}/plans/${dateKey}`);
          }
        }

        if (profile.notifications.plannerReminders) {
          const remKey = `plan-ready-${dateKey}-${Date.now()}`;
          setAlerts((prev) => [
            {
              id: remKey,
              type: 'planner',
              severity: 'info',
              title: 'Daily Air-Safe Plan Generated',
              message: `Created ${newPlan.items.length} time-specific activities for ${newPlan.locationName}.`,
              timestamp: new Date().toISOString(),
              read: false,
            },
            ...prev,
          ]);
        }
        showToast('Personalized daily plan ready', 'success');
      } catch (err: any) {
        setPlanError(err?.message || 'Unable to generate daily plan.');
        showToast(err?.message || 'Planner failed', 'error');
      } finally {
        setPlanLoading(false);
      }
    },
    [aqiData, aqiScale, planInputs, profile, showToast, user]
  );

  const updatePlanItems = useCallback(
    async (items: PlanItem[]) => {
      if (!dailyPlan) return;
      const updated = { ...dailyPlan, items, updatedAtIso: new Date().toISOString() };
      setDailyPlan(updated);

      if (user) {
        const planRef = doc(db, 'users', user.uid, 'plans', dailyPlan.dateKey);
        try {
          await updateDoc(planRef, {
            items: items.slice(0, 16),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/plans/${dailyPlan.dateKey}`);
        }
      }
    },
    [dailyPlan, user]
  );

  // Send AI Chat Message
  const sendChatMessage = useCallback(
    async (text: string) => {
      const clean = clampString(text, 2000);
      if (!clean) return;
      setChatLoading(true);
      setChatError(null);

      const aqiSnapLabel = aqiData
        ? `${aqiData.locationName} · AQI ${getDisplayAqi(aqiData.current, aqiScale)} · PM2.5 ${aqiData.current.pm25} µg/m³`
        : 'Live AQI unavailable';

      const userMsg: ChatMessage = {
        id: `local-u-${Date.now()}`,
        role: 'user',
        content: clean,
        aqiContext: aqiSnapLabel,
        createdAtIso: new Date().toISOString(),
      };

      const historySnapshot = [...chatMessages, userMsg];
      if (!user) {
        setChatMessages(historySnapshot);
      } else {
        try {
          await addDoc(collection(db, 'users', user.uid, 'chat_messages'), {
            uid: user.uid,
            role: 'user',
            content: clean,
            aqiContext: clampString(aqiSnapLabel, 300),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/chat_messages`);
        }
      }

      try {
        const resp = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: clean,
            history: chatMessages.slice(-8),
            aqiData,
            profile,
          }),
        });
        const json = await resp.json();
        if (!resp.ok) {
          throw new Error(json.error || 'Assistant could not reply.');
        }

        const replyText = clampString(json.reply || '', 8000);
        if (!user) {
          setChatMessages((prev) => [
            ...prev,
            {
              id: `local-a-${Date.now()}`,
              role: 'assistant',
              content: replyText,
              aqiContext: aqiSnapLabel,
              createdAtIso: new Date().toISOString(),
            },
          ]);
        } else {
          try {
            await addDoc(collection(db, 'users', user.uid, 'chat_messages'), {
              uid: user.uid,
              role: 'assistant',
              content: replyText,
              aqiContext: clampString(aqiSnapLabel, 300),
              createdAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/chat_messages`);
          }
        }
      } catch (err: any) {
        setChatError(err?.message || 'Unable to reach Gemini AI assistant.');
      } finally {
        setChatLoading(false);
      }
    },
    [aqiData, aqiScale, chatMessages, profile, user]
  );

  const clearChatHistory = useCallback(async () => {
    if (!user) {
      setChatMessages([]);
      showToast('Chat history cleared', 'info');
      return;
    }
    try {
      await Promise.all(
        chatMessages.map((m) =>
          deleteDoc(doc(db, 'users', user.uid, 'chat_messages', m.id))
        )
      );
      showToast('Chat history cleared', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/chat_messages`);
    }
  }, [chatMessages, showToast, user]);

  // Community Reports CRUD
  const submitReport = useCallback(
    async (payload: {
      category: ReportCategory;
      title: string;
      description: string;
      locationLabel: string;
      lat: number;
      lng: number;
      photoUrl: string;
    }) => {
      if (!user) {
        setAuthModalOpen(true);
        showToast('Sign in with Google to publish community reports', 'info');
        return;
      }

      // Build anonymized reporter alias (never expose email or phone)
      const firstToken = (profile.name || user.displayName || 'Resident').trim().split(/\s+/);
      const alias =
        firstToken.length > 1
          ? `${firstToken[0]} ${firstToken[1][0].toUpperCase()}.`
          : firstToken[0];

      try {
        await addDoc(collection(db, 'community_reports'), {
          category: payload.category,
          title: clampString(payload.title, 120),
          description: clampString(payload.description, 1000),
          locationLabel: clampString(payload.locationLabel, 140),
          lat: Number(payload.lat),
          lng: Number(payload.lng),
          photoUrl: clampString(payload.photoUrl || '', 500),
          status: 'reported',
          confirmationsCount: 1,
          flaggedCount: 0,
          reporterAlias: clampString(alias, 40),
          reporterUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Community pollution report submitted', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'community_reports');
      }
    },
    [profile.name, showToast, user]
  );

  const confirmReport = useCallback(
    async (report: CommunityReport) => {
      if (report.isSample) {
        showToast('Sign in and submit live reports to persist confirmations', 'info');
        return;
      }
      if (!user) {
        setAuthModalOpen(true);
        return;
      }
      if (report.status === 'resolved') return;
      try {
        await updateDoc(doc(db, 'community_reports', report.id), {
          confirmationsCount: report.confirmationsCount + 1,
          updatedAt: serverTimestamp(),
        });
        showToast('Report confirmed by you', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `community_reports/${report.id}`);
      }
    },
    [showToast, user]
  );

  const flagReport = useCallback(
    async (report: CommunityReport) => {
      if (report.isSample) {
        showToast('Sample reports cannot be flagged', 'info');
        return;
      }
      if (!user) {
        setAuthModalOpen(true);
        return;
      }
      if (report.status === 'resolved') return;
      try {
        await updateDoc(doc(db, 'community_reports', report.id), {
          flaggedCount: report.flaggedCount + 1,
          updatedAt: serverTimestamp(),
        });
        showToast('Flagged for community moderation review', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `community_reports/${report.id}`);
      }
    },
    [showToast, user]
  );

  const updateReportStatus = useCallback(
    async (report: CommunityReport, status: ReportStatus) => {
      if (report.isSample || !isAdmin) return;
      try {
        await updateDoc(doc(db, 'community_reports', report.id), {
          status,
          updatedAt: serverTimestamp(),
        });
        showToast(`Status updated to ${status.replace('_', ' ')}`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `community_reports/${report.id}`);
      }
    },
    [isAdmin, showToast]
  );

  const deleteReport = useCallback(
    async (report: CommunityReport) => {
      if (report.isSample || !user) return;
      try {
        await deleteDoc(doc(db, 'community_reports', report.id));
        showToast('Report removed', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `community_reports/${report.id}`);
      }
    },
    [showToast, user]
  );

  const navigateToDashboard = useCallback((view: DashboardView = 'overview') => {
    setActiveView(view);
    setSurface('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <AppContext.Provider
      value={{
        surface,
        setSurface,
        activeView,
        setActiveView,
        navigateToDashboard,
        theme,
        toggleTheme,
        setThemeMode,
        user,
        authReady,
        authLoading,
        authError,
        profile,
        isGuest,
        isAdmin,
        authModalOpen,
        setAuthModalOpen,
        onboardingRequired,
        signInWithGoogle,
        logout,
        saveProfile,
        aqiData,
        aqiLoading,
        aqiError,
        aqiScale,
        setAqiScale,
        refreshAirQuality,
        requestGeolocation,
        geoLoading,
        geoError,
        dailyAdvice,
        dailyAdviceLoading,
        refreshDailyAdvice,
        dailyPlan,
        planInputs,
        setPlanInputs,
        planLoading,
        planError,
        generateDailyPlan,
        updatePlanItems,
        chatMessages,
        chatLoading,
        chatError,
        sendChatMessage,
        clearChatHistory,
        reports,
        reportsLoading,
        submitReport,
        confirmReport,
        flagReport,
        updateReportStatus,
        deleteReport,
        alerts,
        unreadAlertsCount,
        markAllAlertsRead,
        toast,
        showToast,
        mapsApiKey,
        mapsQuotaExceeded,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
