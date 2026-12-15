import Navbar from "@/components/Navbar";
import {Loader,RevealObserver,HoldDiscover} from "@/components/Animations";
import Hero from "@/components/Hero";
import Analytics from "@/components/Analytics";
import ContactForm from "@/components/ContactForm";
import { Agents, Faq, FinalCta, Pricing, Roadmap, Trust } from "@/components/LandingExtras";
import { Developer, Ecosystem, Footer, Stages } from "@/components/Sections";
import { faqs, pricing, site } from "@/lib/content";

export const dynamic = "force-static";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: site.name,
      url: "https://b1labsfun.my.id",
      logo: "https://b1labsfun.my.id/assets/logo.png",
      slogan: site.tagline,
      sameAs: [site.xUrl, site.githubUrl],
    },
    {
      "@type": "WebSite",
      name: site.name,
      url: "https://b1labsfun.my.id",
      description: `${site.tagline} ${site.description}`,
    },
    {
      "@type": "SoftwareApplication",
      name: site.name,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: "https://b1labsfun.my.id/app",
      description: `${site.title}. ${site.description}`,
      offers: pricing.map((plan) => ({
        "@type": "Offer",
        name: `${plan.name} plan`,
        price: plan.price.replace("$", ""),
        priceCurrency: "USD",
        description: plan.credits,
      })),
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
  ],
};

export default function Home() {
  return (
    <main id="main" className="min-h-screen bg-ink text-white">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-black">Skip to content</a>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Loader /><RevealObserver /><Analytics /><Navbar />
      <Hero />
      <Stages />
      <Agents />
      <Ecosystem />
      <Pricing />
      <Trust />
      <Roadmap />
      <Developer />
      <Faq />
      <ContactForm />
      <HoldDiscover /><FinalCta />
      <Footer />
    </main>
  );
}
