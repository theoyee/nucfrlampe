import type { Metadata } from "next";
import Link from "next/link";
import PageIntro from "@/components/layout/PageIntro";
import Actions from "@/components/sections/Actions";
import Icon from "@/components/ui/Icon";
import { buildMetadata } from "@/lib/seo";
import { primary, wrap } from "@/lib/styles";
import { getQuickActions } from "@/services/content";

export const metadata: Metadata = buildMetadata({
  title: "Member services",
  description:
    "Practical support for NUCFRLANMPE members, including membership verification, branch lookup, workplace reporting, and union resources.",
  path: "/member-services/",
});

export default async function MemberServicesPage() {
  const actions = await getQuickActions();

  return (
    <>
      <PageIntro
        title="Member services"
        label="For workers"
        copy="Find practical support for your membership and your workplace."
      />
      <div className="py-10 sm:py-14">
        <Actions actions={actions} />
        <div className={`${wrap} mt-6`}>
          <Link href="/member-login/" className={primary}>
            <Icon name="user" size={17} />
            Member login
          </Link>
        </div>
      </div>
    </>
  );
}
