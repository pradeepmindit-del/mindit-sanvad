import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api.js';

const SiteContext = createContext(null);

const FALLBACK_SETTINGS = {
  brand: 'Mindit Sanvad',
  tagline: 'Explore your Business with Us!',
  whatsapp_number: '918625081924',
  email: 'minditsanvad@gmail.com',
  phone_primary: '+91 8625081924',
  phone_secondary: '+91 9881129239',
  website: 'minditsanvad.com',
  hero_eyebrow: 'Digital marketing · India & UAE',
  hero_title: 'Explore Your Business with Us!',
  hero_text:
    'We connect your business with the digital world through social media, branding, marketing and creative design services.',
  hero_image: '/images/hero.jpg',
  stat_one_value: '300+',
  stat_one_label: 'Campaigns',
  stat_two_value: '150+',
  stat_two_label: 'Happy clients',
  stat_three_value: 'India & UAE',
  stat_three_label: 'Serving businesses',
  about_text:
    'Mindit Sanvad helps businesses explore opportunities in the digital world through social media, branding, marketing and creative design.',
  service_note: '',
  stats_disclaimer: '',
};

export function SiteProvider({ children }) {
  const [settings, setSettings] = useState(FALLBACK_SETTINGS);
  const [services, setServices] = useState([]);
  const [industries, setIndustries] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshSite = useCallback(async () => {
    try {
      setError(null);
      const data = await api.getSite();
      setSettings(data.settings || FALLBACK_SETTINGS);
      setServices(data.services || []);
      setIndustries(data.industries || []);
      setPortfolio(data.portfolio || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSite();
  }, [refreshSite]);

  const waLink = useCallback(
    (message = 'Hello Mindit Sanvad, I would like to discuss your services.') => {
      const digits = (settings?.whatsapp_number || '').replace(/\D/g, '');
      if (!digits) return '/contact';
      return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
    },
    [settings?.whatsapp_number]
  );

  return (
    <SiteContext.Provider
      value={{ settings, services, industries, portfolio, loading, error, refreshSite, waLink }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}
