import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { FeatureStrip } from "@/components/landing/FeatureStrip";
import { WorkflowSection } from "@/components/landing/WorkflowSection";
import { BenefitsSection } from "@/components/landing/BenefitsSection";
import { DashboardShowcase } from "@/components/landing/DashboardShowcase";
import { CapabilitiesSection } from "@/components/landing/CapabilitiesSection";
import { RolePortalsSection } from "@/components/landing/RolePortalsSection";
import { AnalyticsSection } from "@/components/landing/AnalyticsSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { Footer } from "@/components/landing/Footer";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#E6F4FA] dark:bg-[#1B4965] text-[#1B4965] dark:text-[#E6F4FA] overflow-x-hidden transition-colors duration-300">
      <Navbar />
      <main>
        <HeroSection />
        <FeatureStrip />
        <WorkflowSection />
        <BenefitsSection />
        <DashboardShowcase />
        <CapabilitiesSection />
        <RolePortalsSection />
        <AnalyticsSection />
        <TestimonialsSection />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
