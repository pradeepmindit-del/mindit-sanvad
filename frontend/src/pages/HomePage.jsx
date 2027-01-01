import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Mail, MessageCircle, Phone } from 'lucide-react';
import { api } from '../api.js';
import { useSite } from '../context/SiteContext.jsx';
import EnquiryForm from '../components/EnquiryForm.jsx';

const FALLBACK_CLIENTS = [
  { name: 'Abacus', url: '/images/clients/abacus.avif' },
  { name: 'Hotel Manohar', url: '/images/clients/hotel-manohar.jpg' },
  { name: 'Kolhapur Hikers', url: '/images/clients/kolhapur-hikers.webp' },
  { name: 'Kusum IVF', url: '/images/clients/kusum-ivf.png' },
  { name: 'Mahalaxmi', url: '/images/clients/mahalaxmi.png' },
  { name: 'OK Kpur', url: '/images/clients/ok-kpur.png' },
  { name: 'Optimax', url: '/images/clients/optimax.png' },
  { name: 'Pristine', url: '/images/clients/pristine.jpg' },
  { name: 'Sunanda IVF', url: '/images/clients/sunanda-ivf.png' },
  { name: 'Vishwakarma Builders', url: '/images/clients/vishwakarma-builders.png' },
  { name: 'Warana Bank', url: '/images/clients/warana-bank.jpg' },
];

function getClientCategory(item) {
  const key = `${item.name} ${item.url}`.toLowerCase();
  if (/ivf|hospital|clinic|optimax|medical|health|care|pharma|dental/.test(key)) return 'hospital';
  if (/camphor|kpur|ok-/.test(key)) return 'camphor';
  if (/builder|pristine|real|estate|infra|homes/.test(key)) return 'realestate';
  return key;
}

function shuffleWithSpacing(list) {
  if (list.length <= 2) return [...list];

  // Try randomized greedy passes that avoid placing same-category items adjacent (including wrap-around)
  for (let attempt = 0; attempt < 40; attempt++) {
    const pool = [...list];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const result = [];
    while (pool.length > 0) {
      const prevCat = result.length > 0 ? getClientCategory(result[result.length - 1]) : null;
      const isLast = pool.length === 1;
      const firstCat = result.length > 0 ? getClientCategory(result[0]) : null;

      const idx = pool.findIndex((cand) => {
        const cat = getClientCategory(cand);
        if (prevCat && cat === prevCat) return false;
        if (isLast && firstCat && cat === firstCat) return false;
        return true;
      });

      if (idx === -1) break;
      result.push(pool.splice(idx, 1)[0]);
    }

    if (result.length === list.length) return result;
  }

  // Fallback: simple deterministic interleave by category bucket
  const buckets = new Map();
  for (const item of list) {
    const cat = getClientCategory(item);
    if (!buckets.has(cat)) buckets.set(cat, []);
    buckets.get(cat).push(item);
  }
  const groups = Array.from(buckets.values()).sort((a, b) => b.length - a.length);
  const out = [];
  let added = true;
  while (added) {
    added = false;
    for (const g of groups) {
      if (g.length > 0) {
        out.push(g.shift());
        added = true;
      }
    }
  }
  return out;
}

export default function HomePage() {
  const { settings, services, industries, waLink } = useSite();
  const [clients, setClients] = useState(() => shuffleWithSpacing(FALLBACK_CLIENTS));

  useEffect(() => {
    api
      .getClients()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setClients(shuffleWithSpacing(list));
      })
      .catch(() => {});
  }, []);

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">{settings.hero_eyebrow}</span>
            <h1>{settings.hero_title}</h1>
            <p>{settings.hero_text}</p>
            <div className="actions">
              <a className="btn btn-pink" href="#contact">
                <MessageCircle size={16} /> Get a Free Advice for Your Business
              </a>
            </div>
            <div className="stats">
              <div className="stat">
                <strong>{settings.stat_one_value}</strong>
                <span>{settings.stat_one_label}</span>
              </div>
              <div className="stat">
                <strong>{settings.stat_two_value}</strong>
                <span>{settings.stat_two_label}</span>
              </div>
              <div className="stat">
                <strong>{settings.stat_three_value}</strong>
                <span>{settings.stat_three_label}</span>
              </div>
            </div>
            {settings.stats_disclaimer && <small className="disclaimer">{settings.stats_disclaimer}</small>}
          </div>

          <div className="hero-image">
            <img src={settings.hero_image} alt={`${settings.brand} team collaborating`} />
            <div className="hero-badge">CREATIVE &bull; STRATEGY &bull; GROWTH</div>
          </div>
        </div>
      </section>

      {/* Services (balanced 4 x 2 grid) */}
      <section className="section" id="services">
        <div className="container">
          <div className="heading center">
            <span className="eyebrow">Our services</span>
            <h2>
              Complete Marketing Solutions
              <br />
              for Growing Businesses
            </h2>
            <p>
              Creative strategy and execution to help your brand show up consistently and connect with customers.
            </p>
          </div>
          <div className={services.length % 3 === 0 && services.length % 4 !== 0 ? 'grid-3' : 'grid-4'}>
            {services.map((svc) => {
              const src = svc.image_url?.startsWith('/images/')
                ? `${svc.image_url}${svc.image_url.includes('?') ? '&' : '?'}v=3`
                : svc.image_url;
              return (
                <article key={svc.id} className="service-card">
                  <img src={src} alt={svc.title} />
                  <div className="pad">
                    <h3>{svc.title}</h3>
                    <p>{svc.short_description}</p>
                    <Link className="card-link" to={`/services/${svc.slug}`}>
                      Learn More <ArrowRight size={14} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clients Logo Marquee (below Our Services) */}
      {clients.length > 0 && (
        <section className="clients-section" id="clients" aria-label="Our Clients">
          <div className="container center">
            <span className="eyebrow">Trusted by brands</span>
            <h2 className="clients-heading">Our Clients</h2>
            <p className="clients-sub">
              Businesses, clinics and organizations across India &amp; UAE that grow with {settings.brand}.
            </p>
          </div>
          <div className="marquee">
            <div className="marquee-track">
              {[0, 1].map((copy) => (
                <div className="marquee-group" key={copy} aria-hidden={copy === 1 ? 'true' : undefined}>
                  {clients.map((client) => (
                    <div className="client-logo-card" key={`${copy}-${client.url}`} title={client.name}>
                      <img src={`${client.url}?v=3`} alt={copy === 0 ? client.name : ''} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Why Mindit */}
      <section className="section section-soft">
        <div className="container split">
          <div className="feature-img">
            <img
              src="/images/why-mindit.jpg"
              alt="Creative team planning a campaign"
              loading="lazy"
            />
          </div>
          <div>
            <span className="eyebrow">Why {settings.brand}</span>
            <h2>
              We turn good ideas into <span className="pinktext">meaningful growth.</span>
            </h2>
            <p>{settings.about_text}</p>
            <ul className="checks">
              <li>
                <CheckCircle2 size={18} /> Marketing built around your business goals
              </li>
              <li>
                <CheckCircle2 size={18} /> Creative content tailored to your audience&apos;s platforms
              </li>
              <li>
                <CheckCircle2 size={18} /> India and UAE market focus
              </li>
              <li>
                <CheckCircle2 size={18} /> Broadcast &amp; OTT ad reach across ZEE5, Hotstar &amp; SonyLIV
              </li>
              <li>
                <CheckCircle2 size={18} /> Consistent communication and clear KPI reporting
              </li>
            </ul>
            <Link className="btn btn-dark" to="/about">
              Know More About {settings.brand} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Industries (fixed duplicate ID bug!) */}
      <section className="section" id="industries">
        <div className="container">
          <div className="heading center">
            <span className="eyebrow">Industries we serve</span>
            <h2>
              Marketing solutions for <span className="pinktext">your industry.</span>
            </h2>
            <p>Relevant content and campaigns shaped around the audiences you want to reach.</p>
          </div>
          <div className="grid-4" id="industries-grid">
            {industries.map((ind) => {
              const src = ind.image_url?.startsWith('/images/')
                ? `${ind.image_url}${ind.image_url.includes('?') ? '&' : '?'}v=3`
                : ind.image_url;
              return (
                <Link
                  key={ind.id}
                  className="industry-card"
                  to={ind.target_service_slug ? `/services/${ind.target_service_slug}` : '/contact'}
                >
                  <img src={src} alt={ind.title} />
                  <div className="industry-overlay">
                    <strong>{ind.title}</strong>
                    {ind.description && <span>{ind.description}</span>}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="banner">
        <div className="container banner-in">
          <div>
            <h2>Let&apos;s Grow Your Brand Together!</h2>
            <p>Talk to {settings.brand} about your next campaign or monthly content plan.</p>
          </div>
          <a
            className="btn btn-white"
            href={waLink('Hello Mindit Sanvad, I would like to discuss growing my brand.')}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={16} /> Chat on WhatsApp
          </a>
        </div>
      </section>

      {/* Contact */}
      <section className="section" id="contact">
        <div className="container contact-grid">
          <div>
            <span className="eyebrow">Start a conversation</span>
            <h2>
              Tell us about your <span className="pinktext">business goals.</span>
            </h2>
            <p>
              Share a few details and our team will reach out. Every submission is saved securely in our system
              with instant WhatsApp follow-up.
            </p>

            <div className="contact-meta">
              {settings.email && (
                <a className="contact-item" href={`mailto:${settings.email}`}>
                  <Mail size={20} color="#d07020" />
                  <div>
                    <strong>Email</strong>
                    <span>{settings.email}</span>
                  </div>
                </a>
              )}
              {settings.phone_primary && (
                <a
                  className="contact-item"
                  href={waLink('Hello Mindit Sanvad, I would like to enquire.')}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={20} color="#20c66b" />
                  <div>
                    <strong>WhatsApp</strong>
                    <span>{settings.phone_primary}</span>
                  </div>
                </a>
              )}
              {settings.phone_secondary && (
                <a className="contact-item" href={`tel:${settings.phone_secondary.replace(/\s+/g, '')}`}>
                  <Phone size={20} color="#3b5880" />
                  <div>
                    <strong>Phone</strong>
                    <span>{settings.phone_secondary}</span>
                  </div>
                </a>
              )}
            </div>
          </div>

          <EnquiryForm source="homepage" />
        </div>
      </section>
    </>
  );
}
