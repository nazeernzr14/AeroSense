import { AppProvider, useApp } from './context/AppContext';
import { AuthModal } from './components/AuthModal';
import { DashboardShell } from './components/DashboardShell';
import { LandingPage } from './components/LandingPage';
import { AiAssistantView } from './components/views/AiAssistantView';
import { AirQualityView } from './components/views/AirQualityView';
import { CommunityReportsView } from './components/views/CommunityReportsView';
import { DailyPlannerView } from './components/views/DailyPlannerView';
import { EcoAlternativesView } from './components/views/EcoAlternativesView';
import { FamilyProtectionView } from './components/views/FamilyProtectionView';
import { IndoorHacksView } from './components/views/IndoorHacksView';
import { OverviewView } from './components/views/OverviewView';
import {
  ProfileView,
  SettingsView,
} from './components/views/ProfileAndSettingsViews';

function BreatheWiseRouter() {
  const { surface, activeView, toast, mapsQuotaExceeded } = useApp();

  const renderDashboardView = () => {
    switch (activeView) {
      case 'overview':
        return <OverviewView />;
      case 'air-quality':
        return <AirQualityView />;
      case 'ai-assistant':
        return <AiAssistantView />;
      case 'daily-planner':
        return <DailyPlannerView />;
      case 'indoor-hacks':
        return <IndoorHacksView />;
      case 'eco-alternatives':
        return <EcoAlternativesView />;
      case 'community-reports':
        return <CommunityReportsView />;
      case 'family-protection':
        return <FamilyProtectionView />;
      case 'profile':
        return <ProfileView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <OverviewView />;
    }
  };

  return (
    <>
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {surface === 'landing' ? (
        <LandingPage />
      ) : (
        <DashboardShell>{renderDashboardView()}</DashboardShell>
      )}

      <AuthModal />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg border text-xs font-medium shadow-lg transition-all ${
            toast.type === 'error'
              ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800 text-red-900 dark:text-red-100'
              : toast.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
              : 'bg-white dark:bg-[#151B19] border-neutral-200 dark:border-neutral-700 text-[#111814] dark:text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BreatheWiseRouter />
    </AppProvider>
  );
}
