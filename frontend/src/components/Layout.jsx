import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, MessageCircle, X } from 'lucide-react';
import { useSite } from '../context/SiteContext.jsx';

function BrandLogo({ brand, onDark = false }) {
  return (
    <Link className={`logo ${onDark ? 'logo-on-dark' : ''}`} to="/" aria-label={brand || 'Mindit Sanvad'}>
      <img src="/logo.png" alt={brand || 'Mindit Sanvad'} className="logo-img" />
    </Link>
  );
}

export default function Layout({ children }) {
  const { settings, services, industries, waLink } = useSite();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const navRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    function handleOutside(e) {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentYear = new Date().getFullYear();

  return (
    <>
      <div className="topbar">
        <div className="container topbar-in">
          <span>Creative ideas. Measurable growth.</span>
          <span>Serving India &amp; UAE</span>
        </div>
      </div>

      <header className="navbar" ref={navRef}>
        <div className="container nav-in">
          <BrandLogo brand={settings.brand} tagline={settings.tagline} />

          <nav className="nav-links" aria-label="Primary navigation">
            <NavLink className="nav-link" to="/" end>
              Home
            </NavLink>

            <div className="nav-dropdown">
              <button
                type="button"
                className="nav-drop-btn"
                aria-expanded={openMenu === 'services'}
                onClick={() => setOpenMenu((m) => (m === 'services' ? null : 'services'))}
              >
                Services <ChevronDown size={15} />
              </button>
              {openMenu === 'services' && (
                <div className="dropdown-menu">
                  {services.map((svc) => (
                    <Link key={svc.id} className="dropdown-item" to={`/services/${svc.slug}`}>
                      {svc.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="nav-dropdown">
              <button
                type="button"
                className="nav-drop-btn"
                aria-expanded={openMenu === 'industries'}
                onClick={() => setOpenMenu((m) => (m === 'industries' ? null : 'industries'))}
              >
                Industries <ChevronDown size={15} />
              </button>
              {openMenu === 'industries' && (
                <div className="dropdown-menu">
                  {industries.map((ind) => (
                    <Link
                      key={ind.id}
                      className="dropdown-item"
                      to={ind.target_service_slug ? `/services/${ind.target_service_slug}` : '/#industries'}
                    >
                      {ind.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <NavLink className="nav-link" to="/about">
              About
            </NavLink>
            <NavLink className="nav-link" to="/contact">
              Contact
            </NavLink>
          </nav>

          <a
            className="btn btn-pink nav-cta"
            href={waLink('Hello Mindit Sanvad, I would like a free advice for my business.')}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={16} /> Chat on WhatsApp
          </a>

          <button
            type="button"
            className="menu-btn"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>

        <div className={`mobile-drawer ${mobileOpen ? 'open' : ''}`}>
          <Link to="/">Home</Link>
          <span style={{ color: '#ffb105', fontSize: 12, fontWeight: 800, marginTop: 8 }}>SERVICES</span>
          <div className="mobile-sub">
            {services.map((svc) => (
              <Link key={svc.id} to={`/services/${svc.slug}`}>
                {svc.title}
              </Link>
            ))}
          </div>
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
          <a
            className="btn btn-pink"
            style={{ marginTop: 10, justifyContent: 'center' }}
            href={waLink('Hello Mindit Sanvad, I would like a free advice for my business.')}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={16} /> Chat on WhatsApp
          </a>
        </div>
      </header>

      <main>{children}</main>

      <footer className="footer">
        <div className="container">
          <div className="foot-grid">
            <div>
              <BrandLogo brand={settings.brand} onDark />
              <p style={{ marginTop: 14 }}>
                Social media, branding, creative content and digital advertising for ambitious businesses in India
                and the UAE.
              </p>
            </div>
            <div>
              <h4>Explore</h4>
              <Link to="/">Home</Link>
              <Link to="/about">About {settings.brand}</Link>
              <Link to="/contact">Contact</Link>
              <Link to="/privacy">Privacy &amp; Terms</Link>
            </div>
            <div>
              <h4>Services</h4>
              {services.slice(0, 5).map((svc) => (
                <Link key={svc.id} to={`/services/${svc.slug}`}>
                  {svc.title}
                </Link>
              ))}
            </div>
            <div>
              <h4>Get in touch</h4>
              {settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
              {settings.phone_primary && (
                <a href={`tel:${settings.phone_primary.replace(/\s+/g, '')}`}>{settings.phone_primary}</a>
              )}
              {settings.phone_secondary && (
                <a href={`tel:${settings.phone_secondary.replace(/\s+/g, '')}`}>{settings.phone_secondary}</a>
              )}
              <a
                href={waLink('Hello Mindit Sanvad, I would like to enquire.')}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp {settings.brand}
              </a>
              <Link to="/admin">Admin Login</Link>
            </div>
          </div>

          <div className="copy">
            <span>
              © {currentYear} {settings.brand}. All rights reserved.
            </span>
            <span>India · UAE · {settings.website}</span>
          </div>
        </div>
      </footer>

      <a
        className="whatsapp-float"
        href={waLink('Hello Mindit Sanvad, I visited your website and would like to discuss your services.')}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle size={27} />
      </a>
    </>
  );
}
