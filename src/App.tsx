import React from 'react';
import { Loader2 } from 'lucide-react';
import { FamilyNestProvider, useFamilyNest } from './context/FamilyNestContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { FamilyOnboardingScreen, SignInScreen } from './components/auth/AuthScreen';
import { AppShell } from './components/layout/AppShell';
import { MediaViewer } from './components/modals/MediaViewer';
import { HomeView } from './components/views/HomeView';
import { MemoriesView } from './components/views/MemoriesView';
import { FamilyView } from './components/views/FamilyView';
import { ActivityView } from './components/views/ActivityView';
import { MoreView } from './components/views/MoreView';
import { FamilyMapView } from './components/views/FamilyMapView';
import { WeightLossView } from './components/views/WeightLossView';
import { TasksView } from './components/views/TasksView';
import { DiaryView } from './components/views/DiaryView';
import { EventsView } from './components/views/EventsView';
import { HouseholdView } from './components/views/HouseholdView';
import { NotificationsView } from './components/views/NotificationsView';
import { SettingsView } from './components/views/SettingsView';

const RouteContent: React.FC = () => {
  const { activeRoute } = useFamilyNest();

  switch (activeRoute) {
    case 'home':
      return <HomeView />;
    case 'memories':
      return <MemoriesView />;
    case 'family':
      return <FamilyView />;
    case 'activity':
      return <ActivityView />;
    case 'more':
      return <MoreView />;
    case 'map':
      return <FamilyMapView />;
    case 'weight-loss':
      return <WeightLossView />;
    case 'tasks':
      return <TasksView />;
    case 'diary':
      return <DiaryView />;
    case 'events':
      return <EventsView />;
    case 'household':
      return <HouseholdView />;
    case 'notifications':
      return <NotificationsView />;
    case 'settings':
      return <SettingsView />;
    default:
      return <HomeView />;
  }
};

const AuthGate: React.FC = () => {
  const { authUser, authLoading, familyId } = useFamilyNest();

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 fn-ambient-bg text-[var(--fn-text-muted)]">
        <div className="px-5 py-3 rounded-full fn-glass-float flex items-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-[var(--fn-accent)]" />
          <span className="text-sm font-medium text-[var(--fn-text)]">Loading Family Nest…</span>
        </div>
      </div>
    );
  }

  if (!authUser) {
    return <SignInScreen />;
  }

  if (!familyId) {
    return <FamilyOnboardingScreen />;
  }

  return (
    <>
      <AppShell>
        <RouteContent />
      </AppShell>
      <MediaViewer />
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <FamilyNestProvider>
        <AuthGate />
      </FamilyNestProvider>
    </ErrorBoundary>
  );
}
