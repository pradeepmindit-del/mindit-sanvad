import React, { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import ServiceDetailPage from './pages/ServiceDetailPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import PrivacyPage from './pages/PrivacyPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/admin" element={<AdminPage />} />
        <Route
          path="/"
          element={
            <Layout>
              <HomePage />
            </Layout>
          }
        />
        <Route
          path="/services/:slug"
          element={
            <Layout>
              <ServiceDetailPage />
            </Layout>
          }
        />
        <Route
          path="/about"
          element={
            <Layout>
              <AboutPage />
            </Layout>
          }
        />
        <Route path="/portfolio" element={<Navigate to="/" replace />} />
        <Route
          path="/contact"
          element={
            <Layout>
              <ContactPage />
            </Layout>
          }
        />
        <Route
          path="/privacy"
          element={
            <Layout>
              <PrivacyPage />
            </Layout>
          }
        />
        {/* Clean redirects for legacy .html URLs */}
        <Route path="/about.html" element={<Navigate to="/about" replace />} />
        <Route path="/portfolio.html" element={<Navigate to="/portfolio" replace />} />
        <Route path="/social-media.html" element={<Navigate to="/services/social-media" replace />} />
        <Route path="/reels-video.html" element={<Navigate to="/#services" replace />} />
        <Route path="/advertising.html" element={<Navigate to="/#services" replace />} />
        <Route path="/content.html" element={<Navigate to="/#services" replace />} />
        <Route path="/branding.html" element={<Navigate to="/services/branding" replace />} />
        <Route path="/marketing.html" element={<Navigate to="/services/marketing" replace />} />
        <Route path="/design.html" element={<Navigate to="/services/design" replace />} />
        <Route path="/clinic-marketing.html" element={<Navigate to="/services/clinic-marketing" replace />} />
        <Route path="/admin.html" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
