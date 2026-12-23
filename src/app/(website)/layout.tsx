import type { ReactNode } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ScrollReveal from "@/components/layout/ScrollReveal";
import {
  getNavigation,
  getSearchIndex,
  getSiteSettingsMap,
} from "@/services/content";

export default async function WebsiteLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [nav, searchIndex, settings] = await Promise.all([
    getNavigation(),
    getSearchIndex(),
    getSiteSettingsMap(),
  ]);

  return (
    <ScrollReveal>
      <Header nav={nav} searchIndex={searchIndex} settings={settings} />
      <main id="main" tabIndex={-1} className="scroll-mt-32">
        {children}
      </main>
      <Footer nav={nav} settings={settings} />
    </ScrollReveal>
  );
}
