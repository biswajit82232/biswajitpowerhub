import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import App from './App.jsx';
import { AuthProvider } from '@/context/AuthContext';
import { LocaleProvider } from '@/context/LocaleContext';
import { SiteSettingsProvider } from '@/context/SiteSettingsContext';
import { FinanceSettingsProvider } from '@/context/FinanceSettingsContext';
import { SitePhotosProvider } from '@/context/SitePhotosContext';
import { SaleOffersProvider } from '@/context/SaleOffersContext';
import { ToastProvider } from '@/components/ui/Toast';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { reportClientError } from '@/lib/clientError';
import { registerShowroomOffline } from '@/lib/registerShowroomOffline';
import './index.css';
import './styles/homeHeroTextMotion.css';

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    reportClientError(event.reason, { source: 'unhandledrejection' });
  });
}

const root = document.getElementById('root');
let mounted = false;

function onStylesheetLoad(event) {
  if (event.target?.tagName === 'LINK' && event.target.rel === 'stylesheet') mountApp();
}

function SiteDataProviders({ children }) {
  const { pathname } = useLocation();
  // Sign-in only needs authentication, not public catalogue, offers or photos.
  if (/^\/admin\/login\/?$/i.test(pathname)) return children;
  return (
    <SiteSettingsProvider>
      <FinanceSettingsProvider>
        <SitePhotosProvider>
          <SaleOffersProvider>{children}</SaleOffersProvider>
        </SitePhotosProvider>
      </FinanceSettingsProvider>
    </SiteSettingsProvider>
  );
}

function mountApp() {
  if (mounted) return true;
  // Keep styled, usable public HTML in place if only the script arrived.
  if (root.querySelector(':scope > #seo-static')
    && getComputedStyle(document.documentElement).getPropertyValue('--bph-app-styles').trim() !== 'ready') {
    return false;
  }
  mounted = true;
  document.removeEventListener('load', onStylesheetLoad, true);
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <ErrorBoundary>
        <HelmetProvider>
          <BrowserRouter>
            <AuthProvider>
              <LocaleProvider>
                <ToastProvider>
                  <SiteDataProviders>
                    <App />
                  </SiteDataProviders>
                </ToastProvider>
              </LocaleProvider>
            </AuthProvider>
          </BrowserRouter>
        </HelmetProvider>
      </ErrorBoundary>
    </React.StrictMode>
  );
  return true;
}

if (!mountApp()) document.addEventListener('load', onStylesheetLoad, true);

registerShowroomOffline();
