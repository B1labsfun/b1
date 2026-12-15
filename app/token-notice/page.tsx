import type { Metadata } from 'next';
import { LegalIntro, LegalPage, LegalSection } from '../_legal/LegalPage';

export const metadata: Metadata = {
  title: 'Token Notice · B1',
  description: 'Official notice: the B1 token has not launched and no contract address is published.',
  icons: { icon: '/assets/favicon.png' },
};

export default function TokenNoticePage() {
  return (
    <LegalPage title="Token Notice">
      <LegalIntro>Last updated 13 December 2026.</LegalIntro>
      <LegalSection heading="Not launched">
        The B1 token has not launched. There is no official contract address, presale, airdrop
        claim or staking contract today.
      </LegalSection>
      <LegalSection heading="Beware imitations">
        Any token, contract or claim page using the B1 name before an announcement on this website
        is not official. DAO proposals and credit locks inside the app are internal signaling with
        platform credits only, without yield.
      </LegalSection>
      <LegalSection heading="Official source">
        Launch details, if any, will be published first on this website and linked from the
        homepage.
      </LegalSection>
    </LegalPage>
  );
}
