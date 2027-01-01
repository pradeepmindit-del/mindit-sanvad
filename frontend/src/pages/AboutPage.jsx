import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MessageCircle } from 'lucide-react';
import { useSite } from '../context/SiteContext.jsx';

export default function AboutPage() {
  const { settings, waLink } = useSite();

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">About {settings.brand}</span>
          <h1>
            Creative thinking for businesses ready to <span className="pinktext">grow.</span>
          </h1>
          <p>{settings.about_text}</p>
          <div className="actions">
            <Link className="btn btn-pink" to="/contact">
              Start a conversation <ArrowRight size={16} />
            </Link>
            <a
              className="btn btn-outline-dark"
              href={waLink(`Hello ${settings.brand}, I would like to learn more about your agency.`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} /> WhatsApp Us
            </a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <div>
            <span className="eyebrow">Our philosophy</span>
            <h2>Make marketing useful, consistent and connected.</h2>
            <p>
              We believe strong digital marketing starts with understanding a business and its customers.
              Creative work should have a purpose, and every campaign should create opportunities to learn.
            </p>
            <p>
              Our role is to bring strategy, creative production, advertising and brand identity closer together —
              helping businesses across India and the UAE show up with clarity.
            </p>
            <ul className="checks">
              <li>
                <CheckCircle2 size={18} /> Dedicated focus on India &amp; UAE markets
              </li>
              <li>
                <CheckCircle2 size={18} /> Multi-channel reach: social media, podcasts, print, TV &amp; OTT ads (ZEE5, Hotstar, SonyLIV)
              </li>
              <li>
                <CheckCircle2 size={18} /> Practical monthly calendars &amp; transparent KPI reporting
              </li>
            </ul>
            {settings.service_note && <div className="note-box">{settings.service_note}</div>}
          </div>
          <div className="feature-img">
            <img
              src="/images/why-mindit.jpg"
              alt="Team collaborating"
            />
          </div>
        </div>
      </section>

      <section className="banner">
        <div className="container banner-in">
          <div>
            <h2>{settings.tagline}</h2>
            <p>Connect with {settings.brand} to plan your next quarter.</p>
          </div>
          <Link className="btn btn-white" to="/contact">
            Get a Free Advice for Your Business <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </>
  );
}
