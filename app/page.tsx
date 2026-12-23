import type { Metadata } from "next";
import { fraunces, jetbrainsMono } from "../lib/fonts";
import { HOME_URL } from "../lib/site-url";
import { LandingHeader } from "../components/landing/LandingHeader";
import { LandingHero } from "../components/landing/LandingHero";
import { HowItWorks } from "../components/landing/HowItWorks";
import { PrivacyNotice } from "../components/landing/PrivacyNotice";
import { OriginStory } from "../components/landing/OriginStory";
import { SiteFooter } from "../components/landing/SiteFooter";
import styles from "../components/landing/landing.module.css";

const title = "Uppend — AI-Powered Job Application Tracker";
const description =
  "Track job applications in Uppend. Organize your pipeline in your browser, or create an account for AI job extraction, resume matching, and email reminders.";
const socialImage = {
  url: new URL("/images/uppend-social-v1.png", HOME_URL).href,
  width: 1200,
  height: 630,
  alt: "Uppend, an AI-powered job application tracker.",
};
const googleVerification =
  process.env.VERCEL_ENV === "production"
    ? process.env.GOOGLE_SITE_VERIFICATION?.trim()
    : undefined;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: HOME_URL },
  openGraph: {
    type: "website",
    siteName: "Uppend",
    url: HOME_URL,
    title,
    description,
    images: [{ ...socialImage, type: "image/png" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [socialImage] },
  ...(googleVerification && { verification: { google: googleVerification } }),
};

const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${HOME_URL}#website`,
  name: "Uppend",
  url: HOME_URL,
  creator: {
    "@type": "Person",
    "@id": `${HOME_URL}#creator`,
    name: "Marcus Oliver",
    sameAs: ["https://github.com/mematello", "https://marcusoliver.is-a.dev/"],
  },
};

export default function Home() {
  return (
    <div
      className={`${fraunces.variable} ${jetbrainsMono.variable} ${styles.landingRoot} ${styles.ruledGrid} min-h-screen font-sans`}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(website).replace(/</g, "\\u003c") }}
      />
      {/* Header */}
      <LandingHeader />

      <main className="flex flex-col items-center w-full">
        {/* Hero Section */}
        <LandingHero />

        {/* Stage 2: How It Works */}
        <HowItWorks />

        {/* Stage 2: Privacy Notice */}
        <PrivacyNotice />

        {/* Stage 2: Origin Story */}
        <OriginStory />
      </main>

      {/* Stage 3: Site Footer */}
      <SiteFooter />
    </div>
  );
}
