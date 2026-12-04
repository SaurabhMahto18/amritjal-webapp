import { useEffect } from "react";

import LandingNavbar from "../../../components/landing/LandingNavbar";
import LandingFooter from "../../../components/landing/LandingFooter";
import HeroSection from "../components/HeroSection";
import AboutSection from "../components/AboutSection";
import FeaturesSection from "../components/FeaturesSection";
import HowItWorksSection from "../components/HowItWorksSection";
import TargetAudienceSection from "../components/TargetAudienceSection";
import FAQSection from "../components/FAQSection";
import ContactSection from "../components/ContactSection";
import BusinessChallengesSection from "../components/BusinessChallengesSection";
import PricingSection from "../components/PricingSection";

const SEO = {
  title: "Amrit Jal | Water Delivery & Jar Business Management Software",
  description:
    "Run your water jar and delivery business with Amrit Jal. Manage customers, daily deliveries, jar stock, payments, invoices, expenses and business reports from one easy platform.",
  keywords: [
    "water delivery management software",
    "water jar business software",
    "water can delivery management",
    "water supplier management software",
    "water delivery billing software",
    "water jar inventory management",
    "water delivery app for business",
    "water delivery customer management",
    "water delivery payment tracking",
    "water jar invoice software",
    "water business accounting software",
    "Amrit Jal",
  ].join(", "),
};

const BRAND = {
  name: "Amrit Jal",
  themeColor: "#061722",
};

function setMetaTag(attribute, key, content) {
  if (!content) return;

  let element = document.head.querySelector(
    `meta[${attribute}="${key}"]`
  );

  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }

  element.setAttribute("content", content);
}

function setCanonical(url) {
  let canonical = document.head.querySelector('link[rel="canonical"]');

  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }

  canonical.setAttribute("href", url);
}

function setStructuredData(id, data) {
  let script = document.getElementById(id);

  if (!script) {
    script = document.createElement("script");
    script.id = id;
    script.type = "application/ld+json";
    document.head.appendChild(script);
  }

  script.textContent = JSON.stringify(data);
}

function LandingSEO() {
  useEffect(() => {
    // Keep the canonical URL free of query strings and hash fragments.
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;

    document.title = SEO.title;

    setMetaTag("name", "description", SEO.description);
    setMetaTag("name", "keywords", SEO.keywords);
    setMetaTag("name", "robots", "index, follow, max-image-preview:large");
    setMetaTag("name", "googlebot", "index, follow, max-image-preview:large");
    setMetaTag("name", "author", BRAND.name);
    setMetaTag("name", "theme-color", BRAND.themeColor);

    // Open Graph
    setMetaTag("property", "og:type", "website");
    setMetaTag("property", "og:site_name", BRAND.name);
    setMetaTag("property", "og:title", SEO.title);
    setMetaTag("property", "og:description", SEO.description);
    setMetaTag("property", "og:url", canonicalUrl);
    setMetaTag("property", "og:locale", "en_IN");

    // X / Twitter
    setMetaTag("name", "twitter:card", "summary_large_image");
    setMetaTag("name", "twitter:title", SEO.title);
    setMetaTag("name", "twitter:description", SEO.description);

    setCanonical(canonicalUrl);

    // Structured data: organization, website and software application.
    // No ratings, reviews, prices or unsupported claims are fabricated.
    setStructuredData("amrit-jal-structured-data", {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": `${canonicalUrl}#organization`,
          name: BRAND.name,
          url: canonicalUrl,
        },
        {
          "@type": "WebSite",
          "@id": `${canonicalUrl}#website`,
          name: BRAND.name,
          url: canonicalUrl,
          inLanguage: "en-IN",
          publisher: {
            "@id": `${canonicalUrl}#organization`,
          },
        },
        {
          "@type": "SoftwareApplication",
          "@id": `${canonicalUrl}#software`,
          name: BRAND.name,
          applicationCategory: "BusinessApplication",
          applicationSubCategory:
            "Water delivery and jar business management software",
          operatingSystem: "Web",
          description: SEO.description,
          url: canonicalUrl,
          inLanguage: "en-IN",
          publisher: {
            "@id": `${canonicalUrl}#organization`,
          },
          featureList: [
            "Customer management",
            "Daily water delivery tracking",
            "Jar and inventory management",
            "Payment tracking",
            "Invoices and billing",
            "Expense tracking",
            "Business performance reports",
          ],
        },
      ],
    });
  }, []);

  return null;
}

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#F7FAFC] text-[#101F35] antialiased">
      <LandingSEO />

      <LandingNavbar />

      <main id="main-content" className="relative">
        <HeroSection />
        <BusinessChallengesSection />
        <FeaturesSection />
        <HowItWorksSection />
        <PricingSection />
        <TargetAudienceSection />
        <AboutSection />
        <FAQSection />
        <ContactSection />
      </main>

      <LandingFooter />
    </div>
  );
}
