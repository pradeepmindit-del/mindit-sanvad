import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MessageCircle } from 'lucide-react';
import { api } from '../api.js';
import { useSite } from '../context/SiteContext.jsx';

const PROCESS_STEPS = [
  { num: '01', title: 'Discover', text: 'Understand your business, positioning and target audience.' },
  { num: '02', title: 'Plan', text: 'Agree on a clear creative direction, calendar and KPIs.' },
  { num: '03', title: 'Create', text: 'Produce content, videos and campaign-ready assets.' },
  { num: '04', title: 'Improve', text: 'Review performance and continuously refine results.' },
];

export default function ServiceDetailPage() {
  const { slug } = useParams();
  const { settings, services, waLink } = useSite();
  const cachedService = services.find((s) => s.slug === slug) || null;
  const [service, setService] = useState(cachedService);
  const [loading, setLoading] = useState(!cachedService);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const match = services.find((s) => s.slug === slug) || null;
    if (match) {
      setService(match);
      setLoading(false);
      setError('');
    } else {
      setLoading(true);
      setError('');
    }

    api
      .getService(slug)
      .then((data) => {
        if (active) {
          setService(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active && !match) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, services]);

  if (loading) {
    return (
      <section className="section">
        <div className="container center">
          <p>Loading service details...</p>
        </div>
      </section>
    );
  }

  if (error || !service) {
    return (
      <section className="section">
        <div className="container center">
          <h2>Service not found</h2>
          <p>{error || 'This service page is not currently available.'}</p>
          <Link className="btn btn-pink" to="/">
            Back to Home
          </Link>
        </div>
      </section>
    );
  }

  const msg = service.whatsapp_message || `Hello ${settings.brand}, I would like to discuss ${service.title}.`;

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">{settings.brand} services · India &amp; UAE</span>
          <h1>{service.hero_headline || service.title}</h1>
          <p>{service.hero_subtext || service.short_description}</p>
          <div className="actions">
            <a className="btn btn-pink" href={waLink(msg)} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={16} /> Get a Free Advice for Your Business
            </a>
            <Link className="btn btn-outline-dark" to="/contact">
              Send Enquiry <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <div>
            <span className="eyebrow">What we deliver</span>
            <h2>{service.title}, shaped around your goals.</h2>
            <p>{service.full_description || service.short_description}</p>
            {service.slug === 'newspaper-tv-ads' && (
              <div className="platform-strip">
                <span className="platform-label">Featured Ad Platforms:</span>
                <div className="platform-pills">
                  <span className="platform-pill">ZEE5</span>
                  <span className="platform-pill">Hotstar</span>
                  <span className="platform-pill">SonyLIV</span>
                  <span className="platform-pill">Television</span>
                  <span className="platform-pill">Newspapers</span>
                </div>
              </div>
            )}
            {service.deliverables?.length > 0 && (
              <ul className="checks">
                {service.deliverables.map((item) => (
                  <li key={item}>
                    <CheckCircle2 size={18} /> {item}
                  </li>
                ))}
              </ul>
            )}
            <Link className="btn btn-dark" to="/contact">
              Discuss your requirements <ArrowRight size={16} />
            </Link>
          </div>
          <div className="feature-img">
            <img
              src={
                service.image_url?.startsWith('/images/')
                  ? `${service.image_url}${service.image_url.includes('?') ? '&' : '?'}v=3`
                  : service.image_url
              }
              alt={service.title}
            />
          </div>
        </div>
      </section>

      {/* Unified Process section across ALL service pages */}
      <section className="section section-soft">
        <div className="container center">
          <span className="eyebrow">Our process</span>
          <h2>Discover. Plan. Create. Improve.</h2>
          <div className="grid-4" style={{ marginTop: 32, textAlign: 'left' }}>
            {PROCESS_STEPS.map((step) => (
              <article key={step.num} className="service-card">
                <div className="pad">
                  <span className="eyebrow" style={{ marginBottom: 4 }}>
                    {step.num}
                  </span>
                  <h3>{step.title}</h3>
                  <p style={{ marginBottom: 0 }}>{step.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="banner">
        <div className="container banner-in">
          <div>
            <h2>Let&apos;s make your next campaign count.</h2>
            <p>Tell us what you want to achieve with {service.title}.</p>
          </div>
          <a className="btn btn-white" href={waLink(msg)} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={16} /> Chat with {settings.brand}
          </a>
        </div>
      </section>
    </>
  );
}
