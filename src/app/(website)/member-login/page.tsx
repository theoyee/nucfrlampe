import type { Metadata } from "next";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import MemberForm from "@/components/forms/MemberForm";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Member login",
  description:
    "Preview notice for the NUCFRLANMPE member area. Member accounts are not yet connected.",
  path: "/member-login/",
  noIndex: true,
});

export default function MemberLoginPage() {
  return (
    <>
      <PageIntro
        title="Member login"
        label="Member services"
        copy="Access the member area with your membership credentials."
      />
      <Reading>
        <MemberForm />
      </Reading>
    </>
  );
}
