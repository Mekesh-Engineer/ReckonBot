"use client";

import { motion } from "framer-motion";
import {
  CursorGlow,
  ScrollToTop,
  HeroSection,
  ViewportSection,
  StatsSection,
  HowItWorksSection,
  ShowcaseSection,
  CapabilitiesSection,
  TechStackSection,
  TestimonialsSection,
  PricingSection,
  CtaBanner,
} from "@/components/landing";

export default function HomePage() {
  return (
    <motion.div
      className="hp-page--light"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      style={{
        position: "relative",
        overflowX: "hidden",
        background: "var(--sys-bg-primary)",
      }}
    >
      <CursorGlow />
      <HeroSection />
      <ViewportSection />
      <StatsSection />
      <HowItWorksSection />
      <ShowcaseSection />
      <CapabilitiesSection />
      <TechStackSection />
      <TestimonialsSection />
      <PricingSection />
      <CtaBanner />
      <ScrollToTop />
    </motion.div>
  );
}
