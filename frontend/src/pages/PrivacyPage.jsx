import React from 'react';
import { useSite } from '../context/SiteContext.jsx';

export default function PrivacyPage() {
  const { settings } = useSite();

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Legal</span>
          <h1>Privacy &amp; Terms</h1>
          <p>How {settings.brand} handles enquiry details and website usage.</p>
        </div>
      </section>

      <section className="section">
        <div className="container" style={{ maxWidth: 820 }}>
          <h3>1. Information We Collect</h3>
          <p>
            When you submit an enquiry form on this website, we store the contact details you provide (name,
            business name, email, phone number, market, selected service and message) solely to respond to your
            consultation request.
          </p>

          <h3>2. How We Use Information</h3>
          <p>
            Enquiry details are used by the {settings.brand} team to follow up via email, phone or WhatsApp. We
            do not sell or rent personal contact details to third parties.
          </p>

          <h3>3. WhatsApp Click-to-Chat</h3>
          <p>
            WhatsApp links open WhatsApp directly with a prefilled message for you to review before sending. No
            automated WhatsApp messages are dispatched without your action.
          </p>

          <h3>4. Cookies &amp; Sessions</h3>
          <p>
            Essential HttpOnly session cookies are used exclusively for authenticating administrators inside the
            /admin content manager.
          </p>

          <h3>5. Contact &amp; Data Requests</h3>
          <p>
            To request access, correction or deletion of your enquiry information, email{' '}
            <a href={`mailto:${settings.email}`} style={{ color: 'var(--pink)', fontWeight: 700 }}>
              {settings.email}
            </a>
            .
          </p>
        </div>
      </section>
    </>
  );
}
