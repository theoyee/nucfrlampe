import type { Metadata } from "next";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import BranchFinder from "@/components/forms/BranchFinder";
import { buildMetadata } from "@/lib/seo";
import { getPublishedBranches, getSectors } from "@/services/content";

export const metadata: Metadata = buildMetadata({
  title: "Find my branch",
  description:
    "Search by workplace location and industry to find NUCFRLANMPE branch and zone contacts.",
  path: "/branches/",
});

export default async function BranchesPage() {
  const [sectors, branches] = await Promise.all([
    getSectors(),
    getPublishedBranches(),
  ]);

  return (
    <>
      <PageIntro
        title="Find my branch"
        label="Branches & zones"
        copy="Search by workplace location and industry to find a branch or zone."
      />
      <Reading>
        <BranchFinder sectors={sectors} branches={branches} />
      </Reading>
    </>
  );
}
