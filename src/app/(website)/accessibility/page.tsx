import type { Metadata } from "next";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import { buildMetadata } from "@/lib/seo";
import { panel } from "@/lib/styles";

export const metadata: Metadata = buildMetadata({
  title: "Accessibility",
  description: "Accessibility statement for the NUCFRLANMPE website.",
  path: "/accessibility/",
});

export default function AccessibilityPage() {
  return (
    <>
      <PageIntro title="Accessibility" label="About this website" />
      <Reading>
        <div data-reveal-card className={panel}>
          <p className="text-body leading-relaxed text-muted">
            Use the skip link to jump to the main content. The homepage carousel
            has manual controls and stays still by default when reduced motion
            is enabled.
          </p>
          <p className="mt-4 text-body text-muted">
            [PLACEHOLDER] Approved accessibility statement and feedback contact.
          </p>
        </div>
      </Reading>
    </>
  );
}
