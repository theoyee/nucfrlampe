import type { Metadata } from "next";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import { buildMetadata } from "@/lib/seo";
import { panel } from "@/lib/styles";

export const metadata: Metadata = buildMetadata({
  title: "Privacy",
  description: "Privacy information for the NUCFRLANMPE website.",
  path: "/privacy/",
});

export default function PrivacyPage() {
  return (
    <>
      <PageIntro title="Privacy" label="About this website" />
      <Reading>
        <div data-reveal-card className={panel}>
          <p className="text-body leading-relaxed text-muted">
            This preview does not send or save form entries. Do not enter real
            credentials or personal details.
          </p>
          <p className="mt-4 text-body text-muted">
            [PLACEHOLDER] Approved privacy notice and privacy contact.
          </p>
        </div>
      </Reading>
    </>
  );
}
