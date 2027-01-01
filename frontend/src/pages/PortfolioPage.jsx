import React, { useMemo, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useSite } from '../context/SiteContext.jsx';

export default function PortfolioPage() {
  const { portfolio, waLink } = useSite();
  const [activeCategory, setActiveCategory] = useState('All');
  const [selected, setSelected] = useState(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(portfolio.map((item) => item.category).filter(Boolean)));
    return ['All', ...unique];
  }, [portfolio]);

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return portfolio;
    return portfolio.filter((item) => item.category === activeCategory);
  }, [portfolio, activeCategory]);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Selected work</span>
          <h1>
            Our work speaks through <span className="pinktext">creative ideas.</span>
          </h1>
          <p>
            Browse campaigns across healthcare, branding, food &amp; beverage and video production. Click any
            project to view details.
          </p>
        </div>
      </section>

      <section className="section section-dark">
        <div className="container">
          <div className="filter-pills">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`pill ${activeCategory === cat ? 'active' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <p>No portfolio items match this category yet.</p>
          ) : (
            <div className="grid-3">
              {filtered.map((item) => {
                const src = item.image_url?.startsWith('/images/')
                  ? `${item.image_url}${item.image_url.includes('?') ? '&' : '?'}v=3`
                  : item.image_url;
                return (
                  <article
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    className="port-card"
                    onClick={() => setSelected(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(item);
                      }
                    }}
                  >
                    <img src={src} alt={item.title} />
                    <div className="port-card-body">
                      <small>{item.category}</small>
                      <strong>{item.title}</strong>
                      {item.description && <p>{item.description}</p>}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <img src={selected.image_url} alt={selected.title} />
            <div className="modal-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div>
                  <span className="eyebrow">{selected.category}</span>
                  <h3 style={{ margin: 0 }}>{selected.title}</h3>
                  {selected.client_name && (
                    <small style={{ color: 'var(--muted)' }}>Client: {selected.client_name}</small>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  onClick={() => setSelected(null)}
                  aria-label="Close modal"
                >
                  <X size={16} />
                </button>
              </div>
              <p style={{ marginTop: 14 }}>{selected.description}</p>
              <a
                className="btn btn-pink btn-sm"
                href={waLink(`Hello Mindit Sanvad, I would like to discuss a project like "${selected.title}".`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={15} /> Discuss on WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
