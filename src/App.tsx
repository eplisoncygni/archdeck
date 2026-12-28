import { ArchDeckProvider, useArchDeck } from './context/ArchDeckContext';
import { TopHeader } from './components/layout/TopHeader';
import { BottomNav } from './components/layout/BottomNav';
import { FeedView } from './components/views/FeedView';
import { DeepDiveView } from './components/views/DeepDiveView';
import { QuizView } from './components/views/QuizView';
import { InterviewView } from './components/views/InterviewView';
import { VocabBottomSheet } from './components/modals/VocabBottomSheet';
import { ProgressBoardModal } from './components/modals/ProgressBoardModal';
import { WelcomeOnboardingModal } from './components/modals/WelcomeOnboardingModal';
import { SettingsBackupModal } from './components/modals/SettingsBackupModal';

function AppShell() {
  const { state, activeTab } = useArchDeck();

  return (
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      <TopHeader />
      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {activeTab === 'feed' && <FeedView />}
        {activeTab === 'deep' && <DeepDiveView />}
        {activeTab === 'quiz' && <QuizView />}
        {activeTab === 'interview' && state.settings.showInterviewTab && <InterviewView />}
      </main>
      <BottomNav />

      {/* Overlays & Bottom Sheets */}
      <VocabBottomSheet />
      <ProgressBoardModal />
      <WelcomeOnboardingModal />
      <SettingsBackupModal />
    </div>
  );
}

export function App() {
  return (
    <ArchDeckProvider>
      <AppShell />
    </ArchDeckProvider>
  );
}

export default App;
