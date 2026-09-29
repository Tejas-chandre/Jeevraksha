import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import AppRoutes from './routes/AppRoutes';
import FAQChatbot from './components/FAQChatbot';
import IVRCallButton from './components/IVRCallButton';
import ErrorBoundary from './components/common/ErrorBoundary';
import OfflineSyncBridge from './components/system/OfflineSyncBridge';
import './App.css';

function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <AuthProvider>
          <OfflineSyncBridge />
          <ErrorBoundary>
            <AppRoutes />
          </ErrorBoundary>
          <IVRCallButton />
          <FAQChatbot />
        </AuthProvider>
      </BrowserRouter>
    </LanguageProvider>
  );
}

export default App;