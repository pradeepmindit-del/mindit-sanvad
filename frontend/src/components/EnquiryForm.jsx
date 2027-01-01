import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, MessageCircle } from 'lucide-react';
import { api } from '../api.js';
import { useSite } from '../context/SiteContext.jsx';

export default function EnquiryForm({ defaultService = '', source = 'website' }) {
  const { settings, services, waLink } = useSite();
  const serviceOptions = services.map((s) => s.title);

  const [form, setForm] = useState({
    name: '',
    business_name: '',
    email: '',
    phone: '',
    market: 'India',
    service_interest: defaultService || 'Social Media Management',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function buildEnquiryMessage(values) {
    return (
      `Hello ${settings?.brand || 'Mindit Sanvad'}, I would like to enquire.\n` +
      `Name: ${values.name.trim()}\n` +
      `Business: ${values.business_name.trim() || '-'}\n` +
      `Email: ${values.email.trim() || '-'}\n` +
      `Phone: ${values.phone.trim() || '-'}\n` +
      `Market: ${values.market}\n` +
      `Service: ${values.service_interest}\n` +
      `Message: ${values.message.trim() || '-'}`
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const digits = (settings?.whatsapp_number || '').replace(/\D/g, '');
    const instantWaUrl = digits ? waLink(buildEnquiryMessage(form)) : '';

    // Open WhatsApp synchronously inside the submit gesture so browsers allow it
    if (instantWaUrl) {
      window.open(instantWaUrl, '_blank', 'noopener,noreferrer');
    }

    setSubmitting(true);
    try {
      const res = await api.submitEnquiry({ ...form, source });
      const finalWaUrl = res.whatsapp_url || instantWaUrl;
      setResult({ ...res, whatsapp_url: finalWaUrl });

      if (!instantWaUrl && finalWaUrl) {
        window.open(finalWaUrl, '_blank', 'noopener,noreferrer');
      }

      setForm({
        name: '',
        business_name: '',
        email: '',
        phone: '',
        market: 'India',
        service_interest: defaultService || serviceOptions[0] || 'Social Media Management',
        message: '',
      });
    } catch (err) {
      if (instantWaUrl) {
        setResult({ enquiry: null, whatsapp_url: instantWaUrl });
      }
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <h3>Get a Free Advice for Your Business</h3>
      <p style={{ fontSize: 13.5 }}>
        Submitting saves your enquiry for our team and opens WhatsApp directly with your message ready to send.
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      {result && (
        <div className="alert alert-success" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={18} />{' '}
            {result.enquiry
              ? `Enquiry (#${result.enquiry.id}) saved! Opening WhatsApp with your message.`
              : 'Opening WhatsApp with your message.'}
          </span>
          {result.whatsapp_url && (
            <a
              className="btn btn-pink btn-sm"
              style={{ alignSelf: 'flex-start' }}
              href={result.whatsapp_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={15} /> Open WhatsApp Again
            </a>
          )}
        </div>
      )}

      <div className="form-row">
        <div className="field">
          <label htmlFor={`enq-name-${source}`}>Your name *</label>
          <input
            id={`enq-name-${source}`}
            required
            placeholder="Your full name"
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={`enq-biz-${source}`}>Business / brand</label>
          <input
            id={`enq-biz-${source}`}
            placeholder="Company or clinic name"
            value={form.business_name}
            onChange={(e) => update('business_name', e.target.value)}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor={`enq-email-${source}`}>Email</label>
          <input
            id={`enq-email-${source}`}
            type="email"
            placeholder="you@company.com"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={`enq-phone-${source}`}>Phone / WhatsApp</label>
          <input
            id={`enq-phone-${source}`}
            placeholder="+91 / +971 ..."
            value={form.phone}
            onChange={(e) => update('phone', e.target.value)}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor={`enq-market-${source}`}>Market</label>
          <select
            id={`enq-market-${source}`}
            value={form.market}
            onChange={(e) => update('market', e.target.value)}
          >
            <option>India</option>
            <option>UAE</option>
            <option>India + UAE</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor={`enq-service-${source}`}>Service</label>
          <select
            id={`enq-service-${source}`}
            value={form.service_interest}
            onChange={(e) => update('service_interest', e.target.value)}
          >
            {(serviceOptions.length > 0
              ? serviceOptions
              : [
                  'Social Media Management',
                  'Podcast Production',
                  'Branding & Identity',
                  'Marketing Services',
                  'Creative & Print Design',
                  'Doctors & Clinic Marketing',
                  'Election Management',
                  'Newspaper, TV & OTT Ads',
                  'Printing — Start to End',
                ]
            ).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor={`enq-msg-${source}`}>Message</label>
        <textarea
          id={`enq-msg-${source}`}
          placeholder="Tell us about your goals, timeline or campaign idea..."
          value={form.message}
          onChange={(e) => update('message', e.target.value)}
        />
      </div>

      <button className="btn btn-pink" type="submit" disabled={submitting}>
        <MessageCircle size={16} />{' '}
        {submitting ? 'Opening WhatsApp...' : 'Send Enquiry on WhatsApp'} <ArrowRight size={16} />
      </button>
    </form>
  );
}
