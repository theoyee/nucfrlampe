import type { Metadata } from "next";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import MemberForm from "@/components/forms/MemberForm";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Verify membership",
  description:
    "Check the status of your NUCFRLANMPE union membership. Membership register connection pending.",
  path: "/verify/",
});

export default function VerifyPage() {
  return (
    <>
      <PageIntro
        title="Verify membership"
        label="Member services"
        copy="Check the status of your union membership."
      />
      <Reading>
        <MemberForm verify />
      </Reading>
    </>
  );
}
