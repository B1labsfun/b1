import type { CSSProperties, ReactNode } from 'react';

// Shared shell for the preserved legal pages (privacy, terms, token
// notice), matching the original static pages in ~/workspace/b1.
const styles: Record<string, CSSProperties> = {
  page: {
    background: '#03050a',
    color: '#f5f7ff',
    fontFamily: 'Inter, system-ui, sans-serif',
    margin: 0,
    lineHeight: 1.75,
    minHeight: '100vh',
  },
  main: { maxWidth: 820, margin: '0 auto', padding: '72px 24px 120px' },
  logo: { width: 96, height: 'auto', display: 'block' },
  mono: { letterSpacing: '0.18em', textTransform: 'uppercase', fontSize: 12, color: '#6ee7ff' },
  title: { fontSize: 'clamp(40px, 7vw, 72px)', letterSpacing: '-0.04em', lineHeight: 1, margin: '16px 0' },
  heading: { marginTop: 44 },
  text: { color: '#a9b7dc' },
  footer: { marginTop: 56 },
  link: { color: '#6ee7ff' },
};

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={styles.page}>
      <main style={styles.main}>
        <a href="/">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img style={styles.logo} src="/assets/logo.svg" alt="B1" />
        </a>
        <p style={styles.mono}>B1 · Metal Agents Rails</p>
        <h1 style={styles.title}>{title}</h1>
        {children}
        <p style={styles.footer}>
          <a style={styles.link} href="/">Back to B1</a>
          {' · '}
          <a style={styles.link} href="/privacy">Privacy</a>
          {' · '}
          <a style={styles.link} href="/terms">Terms</a>
          {' · '}
          <a style={styles.link} href="/token-notice">Token Notice</a>
        </p>
      </main>
    </div>
  );
}

export function LegalSection({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <>
      <h2 style={styles.heading}>{heading}</h2>
      <p style={styles.text}>{children}</p>
    </>
  );
}

export function LegalIntro({ children }: { children: ReactNode }) {
  return <p style={styles.text}>{children}</p>;
}
