import type { Metadata } from "next";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import { secretariatAddress } from "@/data/site";
import { buildMetadata } from "@/lib/seo";
import { panel } from "@/lib/styles";

import { getSiteSettingsMap } from "@/services/content";

export const metadata: Metadata = buildMetadata({
  title: "Contact the union",
  description:
    "Contact information for the NUCFRLANMPE National Secretariat in Ogun State, Nigeria.",
  path: "/contact/",
});

export default async function ContactPage() {
  const settings = await getSiteSettingsMap();
  const address =
    settings.office_address?.trim() ||
    `${secretariatAddress.lines[0]} ${secretariatAddress.lines[1]}`;
  const phone = settings.contact_phone?.trim() || "[PLACEHOLDER] Phone number";
  const email = settings.contact_email?.trim() || "[PLACEHOLDER] Email address";
  const hours = settings.office_hours?.trim() || "[PLACEHOLDER] Office hours";

  return (
    <>
      <PageIntro
        title="Contact the union"
        label="National Secretariat"
        copy="The National Secretariat is in Ogun State."
      />
      <Reading>
        <dl data-reveal-card className={`${panel} grid gap-4`}>
          {[
            ["Street address", address],
            ["Telephone", phone],
            ["Email", email],
            ["Office hours", hours],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-label font-bold text-union">{label}</dt>
              <dd className="mt-1 text-body">{value}</dd>
            </div>
          ))}
        </dl>
      </Reading>
    </>
  );
}
