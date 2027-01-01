import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  FolderKanban,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  Save,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../api.js';
import { useSite } from '../context/SiteContext.jsx';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'enquiries', label: 'Enquiries', icon: Inbox },
  { id: 'settings', label: 'Brand & Hero', icon: Settings },
  { id: 'services', label: 'Services', icon: Briefcase },
  { id: 'industries', label: 'Industries', icon: Building2 },
  { id: 'portfolio', label: 'Portfolio', icon: FolderKanban },
  { id: 'uploads', label: 'Uploads', icon: ImageIcon },
  { id: 'security', label: 'Security', icon: Lock },
];

export default function AdminPage() {
  const { refreshSite } = useSite();
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: 'admin', password: '' });
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState('overview');
  const [toast, setToast] = useState(null);

  const [stats, setStats] = useState(null);
  const [siteForm, setSiteForm] = useState(null);
  const [services, setServices] = useState([]);
  const [industries, setIndustries] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [enquiryFilter, setEnquiryFilter] = useState('all');
  const [uploads, setUploads] = useState([]);
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' });

  const showToast = useCallback((text, type = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [dash, pub, svcs, inds, ports, enqs, ups] = await Promise.all([
        api.getDashboard(),
        api.getSite(),
        api.adminListServices(),
        api.adminListIndustries(),
        api.adminListPortfolio(),
        api.adminListEnquiries(enquiryFilter),
        api.adminListUploads(),
      ]);
      setStats(dash);
      setSiteForm(pub.settings);
      setServices(
        svcs.map((s) => ({ ...s, deliverablesText: (s.deliverables || []).join('\n') }))
      );
      setIndustries(inds);
      setPortfolio(ports);
      setEnquiries(enqs);
      setUploads(ups);
    } catch (err) {
      if (err.status === 401) {
        setUser(null);
      } else {
        showToast(err.message, 'error');
      }
    }
  }, [enquiryFilter, showToast]);

  useEffect(() => {
    api
      .me()
      .then((res) => {
        if (res.authenticated) setUser(res.username);
      })
      .catch(() => {})
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await api.login(loginForm.username, loginForm.password);
      setUser(res.username);
      setLoginForm({ username: 'admin', password: '' });
    } catch (err) {
      setLoginError(err.message);
    }
  }

  async function handleLogout() {
    try {
      await api.logout();
    } finally {
      setUser(null);
    }
  }

  async function handleUpload(file, onUrl) {
    if (!file) return;
    try {
      const rec = await api.uploadImage(file);
      onUrl(rec.url);
      setUploads((prev) => [rec, ...prev]);
      showToast('Image uploaded. Click Save to publish.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function saveSettings(e) {
    e.preventDefault();
    try {
      const updated = await api.updateSite(siteForm);
      setSiteForm(updated);
      await refreshSite();
      showToast('Website settings saved!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Services CRUD
  async function addService() {
    try {
      const created = await api.adminCreateService({
        title: 'New Service',
        short_description: 'Describe what this service delivers.',
        deliverables: ['Strategy & planning', 'Execution & reporting'],
        image_url: '/images/hero.jpg',
        sort_order: services.length,
        is_active: true,
      });
      setServices((prev) => [
        ...prev,
        { ...created, deliverablesText: (created.deliverables || []).join('\n') },
      ]);
      await refreshSite();
      showToast('Service created.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function saveService(svc) {
    try {
      const payload = {
        slug: svc.slug,
        title: svc.title,
        short_description: svc.short_description,
        hero_headline: svc.hero_headline,
        hero_subtext: svc.hero_subtext,
        full_description: svc.full_description,
        deliverables: (svc.deliverablesText || '')
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        whatsapp_message: svc.whatsapp_message,
        image_url: svc.image_url,
        sort_order: Number(svc.sort_order) || 0,
        is_active: Boolean(svc.is_active),
      };
      const updated = await api.adminUpdateService(svc.id, payload);
      setServices((prev) =>
        prev.map((s) =>
          s.id === svc.id
            ? { ...updated, deliverablesText: (updated.deliverables || []).join('\n') }
            : s
        )
      );
      await refreshSite();
      showToast(`Saved "${updated.title}".`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function deleteService(id, title) {
    if (!window.confirm(`Delete service "${title}"?`)) return;
    try {
      await api.adminDeleteService(id);
      setServices((prev) => prev.filter((s) => s.id !== id));
      await refreshSite();
      showToast('Service deleted.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Industries CRUD
  async function addIndustry() {
    try {
      const created = await api.adminCreateIndustry({
        title: 'New Industry',
        description: 'How Mindit supports this sector.',
        image_url: '/images/industries/corporate-smes.jpg',
        target_service_slug: '',
        sort_order: industries.length,
        is_active: true,
      });
      setIndustries((prev) => [...prev, created]);
      await refreshSite();
      showToast('Industry added.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function saveIndustry(ind) {
    try {
      const updated = await api.adminUpdateIndustry(ind.id, {
        slug: ind.slug,
        title: ind.title,
        description: ind.description,
        image_url: ind.image_url,
        target_service_slug: ind.target_service_slug,
        sort_order: Number(ind.sort_order) || 0,
        is_active: Boolean(ind.is_active),
      });
      setIndustries((prev) => prev.map((x) => (x.id === ind.id ? updated : x)));
      await refreshSite();
      showToast(`Saved "${updated.title}".`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function deleteIndustry(id, title) {
    if (!window.confirm(`Delete industry "${title}"?`)) return;
    try {
      await api.adminDeleteIndustry(id);
      setIndustries((prev) => prev.filter((x) => x.id !== id));
      await refreshSite();
      showToast('Industry deleted.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Portfolio CRUD
  async function addPortfolio() {
    try {
      const created = await api.adminCreatePortfolio({
        title: 'New Campaign',
        category: 'Branding',
        client_name: '',
        description: 'Describe the brief, creative approach and deliverables.',
        image_url: '/images/portfolio/uae-branding.jpg',
        sort_order: portfolio.length,
        is_active: true,
      });
      setPortfolio((prev) => [...prev, created]);
      await refreshSite();
      showToast('Portfolio item added.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function savePortfolio(item) {
    try {
      const updated = await api.adminUpdatePortfolio(item.id, {
        title: item.title,
        category: item.category,
        client_name: item.client_name,
        description: item.description,
        image_url: item.image_url,
        sort_order: Number(item.sort_order) || 0,
        is_active: Boolean(item.is_active),
      });
      setPortfolio((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
      await refreshSite();
      showToast(`Saved "${updated.title}".`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function deletePortfolio(id, title) {
    if (!window.confirm(`Delete portfolio item "${title}"?`)) return;
    try {
      await api.adminDeletePortfolio(id);
      setPortfolio((prev) => prev.filter((x) => x.id !== id));
      await refreshSite();
      showToast('Portfolio item deleted.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Enquiries CRUD
  async function updateEnquiry(id, patch) {
    try {
      const updated = await api.adminUpdateEnquiry(id, patch);
      setEnquiries((prev) => prev.map((e) => (e.id === id ? updated : e)));
      const dash = await api.getDashboard();
      setStats(dash);
      showToast('Enquiry updated.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function deleteEnquiry(id) {
    if (!window.confirm('Delete this enquiry permanently?')) return;
    try {
      await api.adminDeleteEnquiry(id);
      setEnquiries((prev) => prev.filter((e) => e.id !== id));
      const dash = await api.getDashboard();
      setStats(dash);
      showToast('Enquiry deleted.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function deleteUpload(id) {
    if (!window.confirm('Delete this uploaded image file?')) return;
    try {
      await api.adminDeleteUpload(id);
      setUploads((prev) => prev.filter((u) => u.id !== id));
      showToast('Uploaded file deleted.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handlePasswordChange(e) {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm_password) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    try {
      await api.changePassword(pwForm.current_password, pwForm.new_password);
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
      showToast('Password updated successfully.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  if (!authChecked) {
    return (
      <div className="admin-shell">
        <div className="admin-wrap center">
          <p>Checking session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="admin-shell">
        <header className="admin-header">
          <div className="container admin-header-in">
            <Link className="logo logo-on-dark" to="/" aria-label="Mindit Sanvad">
              <img src="/logo.png" alt="Mindit Sanvad" className="logo-img" />
            </Link>
            <Link to="/" className="btn btn-outline btn-sm">
              <ArrowLeft size={14} /> View website
            </Link>
          </div>
        </header>

        <div className="admin-wrap">
          <form className="panel login-box" onSubmit={handleLogin}>
            <h2>Admin sign in</h2>
            <p>Manage site content, images, portfolio projects and client enquiries.</p>
            {loginError && <div className="alert alert-error">{loginError}</div>}
            <div className="field">
              <label htmlFor="admin-user">Username</label>
              <input
                id="admin-user"
                value={loginForm.username}
                onChange={(e) => setLoginForm((f) => ({ ...f, username: e.target.value }))}
                required
                autoComplete="username"
              />
            </div>
            <div className="field">
              <label htmlFor="admin-pass">Password</label>
              <input
                id="admin-pass"
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm((f) => ({ ...f, password: e.target.value }))}
                required
                autoComplete="current-password"
              />
            </div>
            <button className="btn btn-pink" type="submit" style={{ width: '100%' }}>
              Sign in to dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="container admin-header-in">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <Link className="logo logo-on-dark" to="/" aria-label="Mindit Sanvad">
              <img src="/logo.png" alt="Mindit Sanvad" className="logo-img" />
            </Link>
            <div className="admin-subtitle">
              <strong>CMS &amp; Lead Manager</strong>
              <span>Signed in as {user}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <Link to="/" className="btn btn-outline btn-sm">
              <ArrowLeft size={14} /> View site
            </Link>
            <button type="button" className="btn btn-pink btn-sm" onClick={handleLogout}>
              <LogOut size={14} /> Log out
            </button>
          </div>
        </div>
      </header>

      <div className="admin-wrap">
        <div className="admin-tabs">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                className={`admin-tab ${tab === t.id ? 'active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                <Icon size={15} /> {t.label}
                {t.id === 'enquiries' && stats?.enquiries_new > 0 && (
                  <span className="badge badge-new" style={{ marginLeft: 4 }}>
                    {stats.enquiries_new}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && stats && (
          <>
            <div className="stat-cards">
              <div className="stat-card">
                <small>New Enquiries</small>
                <strong style={{ color: 'var(--pink)' }}>{stats.enquiries_new}</strong>
              </div>
              <div className="stat-card">
                <small>Total Enquiries</small>
                <strong>{stats.enquiries_total}</strong>
              </div>
              <div className="stat-card">
                <small>Services</small>
                <strong>{stats.services_count}</strong>
              </div>
              <div className="stat-card">
                <small>Portfolio Items</small>
                <strong>{stats.portfolio_count}</strong>
              </div>
            </div>

            <div className="panel">
              <h3>Quick actions</h3>
              <p>Everything you edit here is stored in SQLAlchemy and updates the public React website live.</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-pink btn-sm" onClick={() => setTab('enquiries')}>
                  <Inbox size={14} /> Review Enquiries
                </button>
                <button type="button" className="btn btn-dark btn-sm" onClick={() => setTab('services')}>
                  <Briefcase size={14} /> Manage Services
                </button>
                <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setTab('portfolio')}>
                  <FolderKanban size={14} /> Update Portfolio
                </button>
                <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setTab('settings')}>
                  <Settings size={14} /> Edit Brand &amp; Hero
                </button>
              </div>
            </div>
          </>
        )}

        {/* ENQUIRIES */}
        {tab === 'enquiries' && (
          <div className="panel">
            <div className="panel-head">
              <h2>Client Enquiries</h2>
              <select
                value={enquiryFilter}
                onChange={(e) => setEnquiryFilter(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--line)' }}
              >
                <option value="all">All statuses</option>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            {enquiries.length === 0 ? (
              <p>No enquiries found for this filter.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Lead</th>
                      <th>Service &amp; Market</th>
                      <th>Message</th>
                      <th>Status &amp; Notes</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enquiries.map((enq) => {
                      const phoneDigits = (enq.phone || '').replace(/\D/g, '');
                      return (
                        <tr key={enq.id}>
                          <td>
                            <strong>{enq.name}</strong>
                            {enq.business_name && <div>{enq.business_name}</div>}
                            {enq.email && <div style={{ color: 'var(--muted)' }}>{enq.email}</div>}
                            {enq.phone && <div style={{ color: 'var(--muted)' }}>{enq.phone}</div>}
                            <small style={{ color: 'var(--muted)' }}>
                              {new Date(enq.created_at).toLocaleString()}
                            </small>
                          </td>
                          <td>
                            <div>{enq.service_interest}</div>
                            <small style={{ color: 'var(--muted)' }}>{enq.market}</small>
                          </td>
                          <td style={{ maxWidth: 260 }}>{enq.message || '-'}</td>
                          <td style={{ minWidth: 200 }}>
                            <select
                              value={enq.status}
                              onChange={(e) => updateEnquiry(enq.id, { status: e.target.value })}
                              style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--line)', marginBottom: 6 }}
                            >
                              <option value="new">new</option>
                              <option value="contacted">contacted</option>
                              <option value="qualified">qualified</option>
                              <option value="closed">closed</option>
                            </select>
                            <textarea
                              defaultValue={enq.notes}
                              placeholder="Internal notes..."
                              rows={2}
                              style={{ width: '100%', padding: 6, borderRadius: 6, border: '1px solid var(--line)', fontSize: 12 }}
                              onBlur={(e) => {
                                if (e.target.value !== enq.notes) {
                                  updateEnquiry(enq.id, { notes: e.target.value });
                                }
                              }}
                            />
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              {phoneDigits && (
                                <a
                                  className="btn btn-outline-dark btn-sm"
                                  href={`https://wa.me/${phoneDigits}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <MessageCircle size={13} /> WhatsApp
                                </a>
                              )}
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => deleteEnquiry(enq.id)}
                              >
                                <Trash2 size={13} /> Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* BRAND & HERO */}
        {tab === 'settings' && siteForm && (
          <form className="panel" onSubmit={saveSettings}>
            <div className="panel-head">
              <h2>Brand, Contact &amp; Hero Settings</h2>
              <button className="btn btn-pink btn-sm" type="submit">
                <Save size={15} /> Save Settings
              </button>
            </div>

            <div className="form-row">
              <div className="field">
                <label>Brand name</label>
                <input
                  value={siteForm.brand || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, brand: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Tagline</label>
                <input
                  value={siteForm.tagline || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, tagline: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label>Email</label>
                <input
                  value={siteForm.email || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, email: e.target.value })}
                />
              </div>
              <div className="field">
                <label>WhatsApp number (digits only with country code)</label>
                <input
                  value={siteForm.whatsapp_number || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, whatsapp_number: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label>Primary phone (displayed)</label>
                <input
                  value={siteForm.phone_primary || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, phone_primary: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Secondary phone (displayed)</label>
                <input
                  value={siteForm.phone_secondary || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, phone_secondary: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label>Website domain</label>
                <input
                  value={siteForm.website || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, website: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Hero eyebrow</label>
                <input
                  value={siteForm.hero_eyebrow || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, hero_eyebrow: e.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label>Hero headline</label>
              <input
                value={siteForm.hero_title || ''}
                onChange={(e) => setSiteForm({ ...siteForm, hero_title: e.target.value })}
              />
            </div>

            <div className="field">
              <label>Hero intro text</label>
              <textarea
                value={siteForm.hero_text || ''}
                onChange={(e) => setSiteForm({ ...siteForm, hero_text: e.target.value })}
              />
            </div>

            <div className="form-row">
              <div className="field">
                <label>Hero image URL</label>
                <input
                  value={siteForm.hero_image || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, hero_image: e.target.value })}
                />
                <label className="btn btn-dark btn-sm" style={{ marginTop: 8, alignSelf: 'flex-start' }}>
                  <Upload size={14} /> Upload Hero Image
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) =>
                      handleUpload(e.target.files?.[0], (url) =>
                        setSiteForm((prev) => ({ ...prev, hero_image: url }))
                      )
                    }
                  />
                </label>
              </div>
              <div>
                <img className="admin-img-preview" src={siteForm.hero_image} alt="Hero preview" />
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label>Stat 1 Value / Label</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    value={siteForm.stat_one_value || ''}
                    onChange={(e) => setSiteForm({ ...siteForm, stat_one_value: e.target.value })}
                  />
                  <input
                    value={siteForm.stat_one_label || ''}
                    onChange={(e) => setSiteForm({ ...siteForm, stat_one_label: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label>Stat 2 Value / Label</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    value={siteForm.stat_two_value || ''}
                    onChange={(e) => setSiteForm({ ...siteForm, stat_two_value: e.target.value })}
                  />
                  <input
                    value={siteForm.stat_two_label || ''}
                    onChange={(e) => setSiteForm({ ...siteForm, stat_two_label: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label>Stat 3 Value / Label</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    value={siteForm.stat_three_value || ''}
                    onChange={(e) => setSiteForm({ ...siteForm, stat_three_value: e.target.value })}
                  />
                  <input
                    value={siteForm.stat_three_label || ''}
                    onChange={(e) => setSiteForm({ ...siteForm, stat_three_label: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label>Stats disclaimer</label>
                <input
                  value={siteForm.stats_disclaimer || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, stats_disclaimer: e.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label>About text</label>
              <textarea
                value={siteForm.about_text || ''}
                onChange={(e) => setSiteForm({ ...siteForm, about_text: e.target.value })}
              />
            </div>

            <div className="field">
              <label>Service note (shown on About page)</label>
              <textarea
                value={siteForm.service_note || ''}
                onChange={(e) => setSiteForm({ ...siteForm, service_note: e.target.value })}
              />
            </div>

            <button className="btn btn-pink" type="submit">
              <Save size={15} /> Save All Brand &amp; Hero Changes
            </button>
          </form>
        )}

        {/* SERVICES CRUD */}
        {tab === 'services' && (
          <div className="panel">
            <div className="panel-head">
              <h2>Services ({services.length})</h2>
              <button type="button" className="btn btn-pink btn-sm" onClick={addService}>
                <Plus size={15} /> Add Service
              </button>
            </div>
            {services.map((svc) => {
              const patch = (k, v) =>
                setServices((prev) => prev.map((x) => (x.id === svc.id ? { ...x, [k]: v } : x)));
              return (
                <div key={svc.id} className="admin-item-card">
                  <div className="form-row">
                    <div>
                      <div className="field">
                        <label>Title</label>
                        <input value={svc.title} onChange={(e) => patch('title', e.target.value)} />
                      </div>
                      <div className="form-row">
                        <div className="field">
                          <label>URL slug</label>
                          <input value={svc.slug} onChange={(e) => patch('slug', e.target.value)} />
                        </div>
                        <div className="field">
                          <label>Sort order</label>
                          <input
                            type="number"
                            value={svc.sort_order}
                            onChange={(e) => patch('sort_order', e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="field">
                        <label>Short card description</label>
                        <textarea
                          value={svc.short_description}
                          onChange={(e) => patch('short_description', e.target.value)}
                        />
                      </div>
                    </div>
                    <div>
                      <img className="admin-img-preview" src={svc.image_url} alt={svc.title} />
                      <div className="field">
                        <label>Image URL</label>
                        <input value={svc.image_url} onChange={(e) => patch('image_url', e.target.value)} />
                      </div>
                      <label className="btn btn-dark btn-sm">
                        <Upload size={14} /> Upload Image
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => handleUpload(e.target.files?.[0], (url) => patch('image_url', url))}
                        />
                      </label>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="field">
                      <label>Detail page headline</label>
                      <input
                        value={svc.hero_headline || ''}
                        onChange={(e) => patch('hero_headline', e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label>WhatsApp prefilled message</label>
                      <input
                        value={svc.whatsapp_message || ''}
                        onChange={(e) => patch('whatsapp_message', e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label>Deliverables (one per line)</label>
                    <textarea
                      value={svc.deliverablesText || ''}
                      onChange={(e) => patch('deliverablesText', e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(svc.is_active)}
                        onChange={(e) => patch('is_active', e.target.checked)}
                      />
                      Visible on website
                    </label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="btn btn-pink btn-sm" onClick={() => saveService(svc)}>
                        <Save size={14} /> Save
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => deleteService(svc.id, svc.title)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* INDUSTRIES CRUD */}
        {tab === 'industries' && (
          <div className="panel">
            <div className="panel-head">
              <h2>Industries ({industries.length})</h2>
              <button type="button" className="btn btn-pink btn-sm" onClick={addIndustry}>
                <Plus size={15} /> Add Industry
              </button>
            </div>
            {industries.map((ind) => {
              const patch = (k, v) =>
                setIndustries((prev) => prev.map((x) => (x.id === ind.id ? { ...x, [k]: v } : x)));
              return (
                <div key={ind.id} className="admin-item-card">
                  <div className="form-row">
                    <div>
                      <div className="field">
                        <label>Title</label>
                        <input value={ind.title} onChange={(e) => patch('title', e.target.value)} />
                      </div>
                      <div className="field">
                        <label>Description</label>
                        <textarea value={ind.description || ''} onChange={(e) => patch('description', e.target.value)} />
                      </div>
                      <div className="form-row">
                        <div className="field">
                          <label>Link to service slug</label>
                          <input
                            value={ind.target_service_slug || ''}
                            placeholder="e.g. clinic-marketing"
                            onChange={(e) => patch('target_service_slug', e.target.value)}
                          />
                        </div>
                        <div className="field">
                          <label>Sort order</label>
                          <input
                            type="number"
                            value={ind.sort_order}
                            onChange={(e) => patch('sort_order', e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                    <div>
                      <img className="admin-img-preview" src={ind.image_url} alt={ind.title} />
                      <div className="field">
                        <label>Image URL</label>
                        <input value={ind.image_url} onChange={(e) => patch('image_url', e.target.value)} />
                      </div>
                      <label className="btn btn-dark btn-sm">
                        <Upload size={14} /> Upload Image
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => handleUpload(e.target.files?.[0], (url) => patch('image_url', url))}
                        />
                      </label>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(ind.is_active)}
                        onChange={(e) => patch('is_active', e.target.checked)}
                      />
                      Visible on website
                    </label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="btn btn-pink btn-sm" onClick={() => saveIndustry(ind)}>
                        <Save size={14} /> Save
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => deleteIndustry(ind.id, ind.title)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* PORTFOLIO CRUD */}
        {tab === 'portfolio' && (
          <div className="panel">
            <div className="panel-head">
              <h2>Portfolio Projects ({portfolio.length})</h2>
              <button type="button" className="btn btn-pink btn-sm" onClick={addPortfolio}>
                <Plus size={15} /> Add Project
              </button>
            </div>
            {portfolio.map((item) => {
              const patch = (k, v) =>
                setPortfolio((prev) => prev.map((x) => (x.id === item.id ? { ...x, [k]: v } : x)));
              return (
                <div key={item.id} className="admin-item-card">
                  <div className="form-row">
                    <div>
                      <div className="field">
                        <label>Title</label>
                        <input value={item.title} onChange={(e) => patch('title', e.target.value)} />
                      </div>
                      <div className="form-row">
                        <div className="field">
                          <label>Category</label>
                          <input value={item.category} onChange={(e) => patch('category', e.target.value)} />
                        </div>
                        <div className="field">
                          <label>Client name</label>
                          <input
                            value={item.client_name || ''}
                            onChange={(e) => patch('client_name', e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="field">
                        <label>Project description</label>
                        <textarea
                          value={item.description || ''}
                          onChange={(e) => patch('description', e.target.value)}
                        />
                      </div>
                    </div>
                    <div>
                      <img className="admin-img-preview" src={item.image_url} alt={item.title} />
                      <div className="field">
                        <label>Image URL</label>
                        <input value={item.image_url} onChange={(e) => patch('image_url', e.target.value)} />
                      </div>
                      <label className="btn btn-dark btn-sm">
                        <Upload size={14} /> Upload Image
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => handleUpload(e.target.files?.[0], (url) => patch('image_url', url))}
                        />
                      </label>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(item.is_active)}
                        onChange={(e) => patch('is_active', e.target.checked)}
                      />
                      Visible on website
                    </label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="btn btn-pink btn-sm" onClick={() => savePortfolio(item)}>
                        <Save size={14} /> Save
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => deletePortfolio(item.id, item.title)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* UPLOADS */}
        {tab === 'uploads' && (
          <div className="panel">
            <div className="panel-head">
              <h2>Uploaded Media ({uploads.length})</h2>
              <label className="btn btn-pink btn-sm">
                <Upload size={14} /> Upload New Image
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) =>
                    handleUpload(e.target.files?.[0], () => showToast('Image added to library.'))
                  }
                />
              </label>
            </div>
            {uploads.length === 0 ? (
              <p>No images uploaded yet. Images uploaded here or in any section appear in this library.</p>
            ) : (
              <div className="grid-3">
                {uploads.map((u) => (
                  <div key={u.id} className="admin-item-card" style={{ marginBottom: 0 }}>
                    <img className="admin-img-preview" src={u.url} alt={u.original_name} />
                    <div style={{ fontSize: 12.5, wordBreak: 'break-all', marginBottom: 8 }}>
                      <strong>{u.original_name}</strong>
                      <div style={{ color: 'var(--muted)' }}>
                        {u.url} ({Math.round(u.size_bytes / 1024)} KB)
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-outline-dark btn-sm"
                        onClick={() => {
                          navigator.clipboard?.writeText(u.url);
                          showToast('URL copied!');
                        }}
                      >
                        Copy URL
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => deleteUpload(u.id)}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SECURITY */}
        {tab === 'security' && (
          <form className="panel" style={{ maxWidth: 520 }} onSubmit={handlePasswordChange}>
            <h2>Change Admin Password</h2>
            <p>Use a strong password of at least 8 characters. Passwords are stored salted with scrypt.</p>
            <div className="field">
              <label>Current password</label>
              <input
                type="password"
                required
                value={pwForm.current_password}
                onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
              />
            </div>
            <div className="field">
              <label>New password (min 8 chars)</label>
              <input
                type="password"
                minLength={8}
                required
                value={pwForm.new_password}
                onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Confirm new password</label>
              <input
                type="password"
                minLength={8}
                required
                value={pwForm.confirm_password}
                onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-pink">
              Update Password
            </button>
          </form>
        )}
      </div>

      {toast && <div className={`toast ${toast.type}`}>{toast.text}</div>}
    </div>
  );
}
