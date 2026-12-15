import type { Metadata } from 'next';
import { LegalIntro, LegalPage, LegalSection } from '../_legal/LegalPage';

export const metadata: Metadata = {
  title: 'Privacy Policy · B1',
  description: 'How B1 handles account, task, document, contact and analytics data.',
  icons: { icon: '/assets/favicon.png' },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <LegalIntro>Last updated 14 December 2026.</LegalIntro>
      <LegalSection heading="What we store">
        Account email and name, hashed password, tasks, steps, documents you upload, usage ledger,
        API key hashes, waitlist email if you join, and contact messages you send.
      </LegalSection>
      <LegalSection heading="How it is used">
        To run agents, enforce credits and permissions, prevent abuse, answer contact messages,
        secure the platform, and send launch news to the waitlist. Data is never sold.
      </LegalSection>
      <LegalSection heading="AI providers">
        Task input and document excerpts you attach are sent to the configured AI provider to
        produce results. Uploaded files are treated as untrusted data.
      </LegalSection>
      <LegalSection heading="Analytics">
        B1 records first party product events such as page views and Launch App clicks. These
        events contain the page path and agent name only. They contain no email, task text, IP
        address or advertising identifier, and B1 honors the browser Do Not Track signal.
      </LegalSection>
      <LegalSection heading="Security and abuse prevention">
        Rate limits, honeypot fields and disposable email checks protect trial credits and the
        contact form. Security logs may be reviewed when abuse is suspected.
      </LegalSection>
      <LegalSection heading="Your control">
        Delete documents and revoke API keys in the app. Use the contact form on the homepage for
        privacy, support, partnership, press and security requests. The official B1 account on X
        is linked from the homepage.
      </LegalSection>
    </LegalPage>
  );
}
