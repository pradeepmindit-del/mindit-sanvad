import React from 'react';
import { Globe, Mail, MessageCircle, Phone } from 'lucide-react';
import { useSite } from '../context/SiteContext.jsx';
import EnquiryForm from '../components/EnquiryForm.jsx';

export default function ContactPage() {
  const { settings, waLink } = useSite();

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Contact {settings.brand}</span>
          <h1>
            Let&apos;s plan your next <span className="pinktext">campaign.</span>
          </h1>
          <p>
            Reach our team for social media management, reels &amp; video, branding, clinic marketing or paid
            advertising across India and the UAE.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container contact-grid">
          <div>
            <h2>Direct channels</h2>
            <p>Submit the enquiry form to save your request with our team, or message us directly.</p>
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
                    <strong>Additional Phone</strong>
                    <span>{settings.phone_secondary}</span>
                  </div>
                </a>
              )}
              {settings.website && (
                <div className="contact-item">
                  <Globe size={20} color="#3b5880" />
                  <div>
                    <strong>Website</strong>
                    <span>{settings.website}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <EnquiryForm source="contact-page" />
        </div>
      </section>
    </>
  );
}
