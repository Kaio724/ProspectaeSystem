import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';

import Dashboard from './pages/Dashboard';
import Prospector from './pages/Prospector';
import MyLeads from './pages/MyLeads';
import Scripts from './pages/Scripts';
import Reports from './pages/Reports';
import Achievements from './pages/Achievements';
import OauthCallback from './pages/OauthCallback';

import { UserProvider } from './contexts/UserContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { GoogleSheetsProvider } from './contexts/GoogleSheetsContext';

export default function App() {
  return (
    <BrowserRouter>
      <UserProvider>
        <ThemeProvider>
          <GoogleSheetsProvider>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />
              <Route path="/prospector" element={<Layout><Prospector /></Layout>} />
              <Route path="/meus-leads" element={<Layout><MyLeads /></Layout>} />
              <Route path="/scripts" element={<Layout><Scripts /></Layout>} />
              <Route path="/relatorios" element={<Layout><Reports /></Layout>} />
              <Route path="/conquistas" element={<Layout><Achievements /></Layout>} />
              <Route path="/oauth-callback" element={<OauthCallback />} />
              
              {/* Fallback to dashboard */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </GoogleSheetsProvider>
        </ThemeProvider>
      </UserProvider>
    </BrowserRouter>
  );
}
