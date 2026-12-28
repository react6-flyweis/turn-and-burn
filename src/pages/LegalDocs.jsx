import { useState } from 'react';
import { FiChevronDown, FiFileText, FiShield, FiTruck, FiDollarSign, FiAlertTriangle, FiCheckSquare, FiTrash2, FiHelpCircle, FiPhoneCall, FiMail, FiMapPin, FiGlobe } from 'react-icons/fi';
import Layout, { base } from '../components/Layout';
import { Link } from '../router';
import { COMPANY_CONTACT, LEGAL_DOCUMENTS, LEGAL_DOCS_ORDER, OFFICIAL_FAQS } from '../legalContent';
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

export function DocumentSections({ slug }) {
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
  return (
    <div className="faq__list">
      {OFFICIAL_FAQS.map((item, i) => {
        const isOpen = openIdx === i;
        return (
          <div className={`faq__item ${isOpen ? 'is-open' : ''}`} key={item.question}>
            <button type="button" onClick={() => setOpenIdx(isOpen ? -1 : i)}>
              <span>{item.question}</span>
              <FiChevronDown size={28} strokeWidth={1.5} />
            </button>
            {isOpen && (
              <div className="faq__answer">
                {item.paragraphs.map((p, pi) => (
                  <p key={pi}>{p}</p>
                ))}
                {item.bullets.length > 0 && (
                  <ul className="legal-list">
                    {item.bullets.map((b, bi) => (
                      <li key={bi}>{b}</li>
                    ))}
                  </ul>
                )}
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
