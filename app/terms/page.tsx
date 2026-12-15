import type { Metadata } from 'next';
import { LegalIntro, LegalPage, LegalSection } from '../_legal/LegalPage';

export const metadata: Metadata = {
  title: 'Terms of Use · B1',
  description: 'Terms for using the B1 autonomous intelligence platform.',
  icons: { icon: '/assets/favicon.png' },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use">
      <LegalIntro>Last updated 14 December 2026.</LegalIntro>
      <LegalSection heading="The service">
        B1 provides AI agents, workflows, compute jobs and developer APIs on a credit basis.
        Credits are internal usage units, not cryptocurrency, securities or stored value.
      </LegalSection>
      <LegalSection heading="Acceptable use">
        No unlawful content, spam, credential theft, impersonation, or attempts to bypass tool
        permissions, rate limits, trial limits or other users isolation. No unrestricted code
        execution through agents. Accounts that abuse the platform may be limited or suspended.
      </LegalSection>
      <LegalSection heading="Availability">
        Features marked Building or Planned are not yet available. AI output can be wrong; verify
        important results before acting on them.
      </LegalSection>
      <LegalSection heading="Credits and payments">
        Trial credits are provided for evaluation and have no cash value. Task estimates are shown
        before a run and longer inputs can cost more. Plan checkout settles only after confirmed
        payment or admin confirmation. Nothing here is an offer of a token or financial return.
      </LegalSection>
      <LegalSection heading="Your content">
        You keep responsibility for documents and instructions you provide. Do not upload content
        you have no right to use, and never provide passwords, seed phrases or private keys.
      </LegalSection>
      <LegalSection heading="Contact">
        Use the contact form on the homepage for support, partnership, press and security reports.
      </LegalSection>
    </LegalPage>
  );
}
