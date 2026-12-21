import React from 'react';
import { useLanguage } from '../context/LanguageContext';

export function AppFooter() {
  const { lang } = useLanguage();
  const currentYear = new Date().getFullYear();

  const rightsText =
    lang === 'en' ? 'All rights reserved.' : 'Tous droits réservés.';

  return (
    <footer style={styles.footer}>
      <div style={styles.inner}>
        <span>
          © {currentYear} <strong> ESD IT</strong> — {rightsText}
        </span>
        <span style={styles.meta}>cargo app Logistic</span>
      </div>
    </footer>
  );
}

const styles = {
  footer: {
    width: '100%',
    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    color: '#e2e8f0',
    borderTop: '1px solid rgba(148, 163, 184, 0.22)',
    padding: '10px 20px',
    fontSize: 13,
    boxSizing: 'border-box',
    marginTop: 'auto'
  },
  inner: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    gap: 8
  },
  meta: {
    fontSize: 12,
    color: '#94a3b8'
  }
};