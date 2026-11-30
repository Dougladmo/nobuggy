import type { ReactNode } from 'react';
import Header from '@/src/components/Header';
import Footer from '@/src/components/Footer';
import CookieBanner from '@/src/consentimento/CookieBanner';

const SiteLayout = ({ children }: { children: ReactNode }) => (
  <>
    <Header />
    {children}
    <Footer />
    <CookieBanner />
  </>
);

export default SiteLayout;
