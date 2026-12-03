import React from 'react';
import { domAnimation, LazyMotion } from 'framer-motion';
import { AppShell } from './components/layout/AppShell';
import { DocumentsPage } from './pages/DocumentsPage';
import { HistoryPage } from './pages/HistoryPage';
import { SurveyStagePage } from './pages/SurveyStagePage';
import { TankSoundingPage } from './pages/TankSoundingPage';
import { VesselSetupPage } from './pages/VesselSetupPage';
import { SurveyProvider, useSurvey } from './store/useSurveyStore';

const MainContent: React.FC = () => {
  const { activeTab } = useSurvey();

  switch (activeTab) {
    case 'vessel':
      return <VesselSetupPage />;
    case 'survey':
      return <SurveyStagePage />;
    case 'tanks':
      return <TankSoundingPage />;
    case 'documents':
      return <DocumentsPage />;
    case 'history':
      return <HistoryPage />;
    default:
      return <SurveyStagePage />;
  }
};

export function App() {
  return (
    <LazyMotion features={domAnimation}>
      <SurveyProvider>
        <AppShell>
          <MainContent />
        </AppShell>
      </SurveyProvider>
    </LazyMotion>
  );
}

export default App;
