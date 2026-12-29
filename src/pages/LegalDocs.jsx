import { useEffect, useState } from 'react';
import { FiChevronDown, FiFileText, FiShield, FiTruck, FiDollarSign, FiAlertTriangle, FiCheckSquare, FiTrash2, FiHelpCircle, FiPhoneCall, FiMail, FiMapPin, FiGlobe } from 'react-icons/fi';
import Layout, { base } from '../components/Layout';
import { Link } from '../router';
import { COMPANY_CONTACT, LEGAL_DOCUMENTS, LEGAL_DOCS_ORDER } from '../legalContent';
import { apiRequest } from '../lib/api';
import './LegalDocs.css';

const DOC_META = {
  'terms': { label: 'Terms of Use', icon: FiFileText },
  'privacy': { label: 'Privacy Policy', icon: FiShield },
  'rental-agreement': { label: 'Rental Agreement', icon: FiTruck },
  'incidental-charges': { label: 'Incidental Charges', icon: FiAlertTriangle },
  'trip-fees': { label: 'Trip Fees Policy', icon: FiDollarSign },
  'roadside-assistance': { label: 'Roadside Assistance', icon: FiPhoneCall },
  'check-in-guide': { label: 'Check-In Guide', icon: FiCheckSquare },
  'data-deletion': { label: 'Data Deletion', icon: FiTrash2 },
  'faq': { label: 'FAQ', icon: FiHelpCircle },
};

const routeFor = (slug, role) => {
  const b = base(role);
  return `${b}/${slug}`;
};

function LegalNav({ activeSlug, role }) {
  return (
    <nav className="legal-nav" aria-label="Legal and policy documents">
      {LEGAL_DOCS_ORDER.map((slug) => {
        const meta = DOC_META[slug];
        if (!meta) return null;
        const Icon = meta.icon;
        const isActive = slug === activeSlug;
        return (
          <Link
            key={slug}
            to={routeFor(slug, role)}
            className={`legal-nav__tab ${isActive ? 'is-active' : ''}`}
          >
            <Icon size={15} />
            <span>{meta.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function renderBlock(block, idx) {
  if (block.type === 'p') {
    return <p key={idx}>{block.text}</p>;
  }
  if (block.type === 'callout') {
    const isEmergency = block.text.startsWith('Emergency');
    return (
      <div key={idx} className={`legal-callout ${isEmergency ? 'legal-callout--danger' : ''}`}>
        {block.text}
      </div>
    );
  }
  if (block.type === 'list') {
    return (
      <ul key={idx} className="legal-list">
        {block.items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    );
  }
  if (block.type === 'table') {
    return (
      <div key={idx} className="legal-table-wrap">
        <table className="legal-table">
          <thead>
            <tr>
              {block.headers.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td key={ci}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return null;
}

const API_DOC_SLUGS = new Set(['terms', 'privacy']);

export function DocumentSections({ slug }) {
  const isApiDoc = API_DOC_SLUGS.has(slug);
  const [cmsSections, setCmsSections] = useState([]);
  const [loading, setLoading] = useState(isApiDoc);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!API_DOC_SLUGS.has(slug)) {
      setCmsSections([]);
      setLoading(false);
      setError('');
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    setCmsSections([]);
    apiRequest(`/content/${slug}`)
      .then((res) => {
        if (!active) return;
        const sections = Array.isArray(res?.data?.sections) ? res.data.sections : [];
        const sorted = [...sections].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setCmsSections(sorted);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || `Unable to load ${slug} content from server.`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (isApiDoc) {
    if (loading) {
      return (
        <div className="terms__card">
          <p style={{ color: '#64748b' }}>Loading content...</p>
        </div>
      );
    }
    if (error) {
      return (
        <div className="terms__card">
          <p style={{ color: '#dc2626' }}>{error}</p>
        </div>
      );
    }
    if (cmsSections.length === 0) {
      return (
        <div className="terms__card">
          <p style={{ color: '#64748b' }}>No content published yet.</p>
        </div>
      );
    }
    return (
      <>
        {cmsSections.map((sec, idx) => (
          <div className="terms__card" key={sec._id || `${slug}-cms-${idx}`}>
            {(sec.heading || sec.title) && <h2>{sec.heading || sec.title}</h2>}
            {Array.isArray(sec.blocks) ? (
              sec.blocks.map((block, bi) => renderBlock(block, bi))
            ) : (
              <p style={{ whiteSpace: 'pre-wrap' }}>{sec.content || sec.body || ''}</p>
            )}
          </div>
        ))}
      </>
    );
  }

  const doc = LEGAL_DOCUMENTS[slug] || LEGAL_DOCUMENTS.terms;
  return (
    <>
      {doc.sections.map((sec, idx) => (
        <div className="terms__card" key={`${slug}-${idx}`}>
          {sec.heading && <h2>{sec.heading}</h2>}
          {sec.blocks.map((block, bi) => renderBlock(block, bi))}
        </div>
      ))}
    </>
  );
}

function ContactCard() {
  return (
    <div className="terms__card legal-contact">
      <h2>Operator &amp; Support Information</h2>
      <p>
        For questions regarding any Turn and Burn policy, agreement, or your account, contact us anytime:
      </p>
      <div className="legal-contact__grid">
        <div>
          <FiMapPin size={18} />
          <span>
            <strong>{COMPANY_CONTACT.name}</strong>
            <br />
            {COMPANY_CONTACT.address}
          </span>
        </div>
        <div>
          <FiPhoneCall size={18} />
          <span>
            <strong>24/7 Support</strong>
            <br />
            <a href={`tel:${COMPANY_CONTACT.phone}`}>{COMPANY_CONTACT.phone}</a>
          </span>
        </div>
        <div>
          <FiMail size={18} />
          <span>
            <strong>Email</strong>
            <br />
            <a href={`mailto:${COMPANY_CONTACT.email}`}>{COMPANY_CONTACT.email}</a>
          </span>
        </div>
        <div>
          <FiGlobe size={18} />
          <span>
            <strong>Website</strong>
            <br />
            <a href={COMPANY_CONTACT.websiteUrl} target="_blank" rel="noreferrer">
              {COMPANY_CONTACT.website}
            </a>
          </span>
        </div>
      </div>
    </div>
  );
}

export function OfficialFaqList({ defaultOpen = 0 }) {
  const [openIdx, setOpenIdx] = useState(defaultOpen);
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    apiRequest('/content/faq')
      .then((res) => {
        if (!active) return;
        const sections = Array.isArray(res?.data?.sections)
          ? res.data.sections
          : Array.isArray(res?.data)
            ? res.data
            : [];
        const sorted = [...sections].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setFaqs(sorted);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load FAQs from server.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <p style={{ color: '#64748b', padding: '16px 0' }}>Loading FAQs...</p>;
  }
  if (error) {
    return <p style={{ color: '#dc2626', padding: '16px 0' }}>{error}</p>;
  }
  if (faqs.length === 0) {
    return <p style={{ color: '#64748b', padding: '16px 0' }}>No FAQs published yet.</p>;
  }

  return (
    <div className="faq__list">
      {faqs.map((item, i) => {
        const isOpen = openIdx === i;
        const question = item.title || item.question || '';
        const answer = item.content || item.answer || '';
        return (
          <div className={`faq__item ${isOpen ? 'is-open' : ''}`} key={item._id || question || i}>
            <button type="button" onClick={() => setOpenIdx(isOpen ? -1 : i)}>
              <span>{question}</span>
              <FiChevronDown size={28} strokeWidth={1.5} />
            </button>
            {isOpen && (
              <div className="faq__answer">
                {item.category && (
                  <p style={{ fontSize: '12px', fontWeight: 600, color: '#0a5cff', marginBottom: '6px' }}>
                    {item.category}
                  </p>
                )}
                <p style={{ whiteSpace: 'pre-wrap' }}>{answer}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function LegalDocPage({ role = 'guest', slug = 'terms', title }) {
  const doc = LEGAL_DOCUMENTS[slug] || LEGAL_DOCUMENTS.terms;
  const pageTitle = title || doc.title;

  return (
    <Layout role={role}>
      <section className="container terms">
        <div className="section-head">
          <h1>{pageTitle}</h1>
          <p className="legal-meta">
            {COMPANY_CONTACT.name} &middot; Updated {COMPANY_CONTACT.lastUpdated}
          </p>
        </div>

        <LegalNav activeSlug={slug} role={role} />

        <DocumentSections slug={slug} />

        <ContactCard />
      </section>
    </Layout>
  );
}

export function FaqPage({ role = 'guest' }) {
  const b = base(role);
  return (
    <Layout role={role}>
      <section className="container terms">
        <div className="section-head">
          <h1>Frequently Asked Questions</h1>
          <p className="legal-meta">
            Can’t find the answer you need?{' '}
            <Link to={role === 'host' ? '/host/more' : `${b}/contact`}>Contact our 24/7 support team</Link> or call{' '}
            <a href={`tel:${COMPANY_CONTACT.phone}`}>{COMPANY_CONTACT.phone}</a>.
          </p>
        </div>

        <LegalNav activeSlug="faq" role={role} />

        <div className="terms__card legal-faq-card">
          <OfficialFaqList defaultOpen={0} />
        </div>

        <ContactCard />
      </section>
    </Layout>
  );
}
