import type { Metadata } from "next";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import ResourcesFilter from "@/components/forms/ResourcesFilter";
import { buildMetadata } from "@/lib/seo";
import { getNotices } from "@/services/content";

export const metadata: Metadata = buildMetadata({
  title: "Circulars & agreements",
  description:
    "Find official NUCFRLANMPE circulars, notices, and agreements in one place.",
  path: "/resources/",
});

export default async function ResourcesPage() {
  const notices = await getNotices();

  return (
    <>
      <PageIntro
        title="Circulars & agreements"
        label="Resources"
        copy="Find union circulars, official notices and agreements in one place."
      />
      <Reading>
        <ResourcesFilter notices={notices} />
      </Reading>
    </>
  );
}
