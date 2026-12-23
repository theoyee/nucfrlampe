import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import Icon from "@/components/ui/Icon";
import { getNavigation, getSearchIndex } from "@/services/content";
import { primary } from "@/lib/styles";

export default async function NotFound() {
  const [nav, searchIndex] = await Promise.all([
    getNavigation(),
    getSearchIndex(),
  ]);

  return (
    <>
      <Header nav={nav} searchIndex={searchIndex} />
      <main id="main" tabIndex={-1} className="scroll-mt-32">
        <PageIntro
          title="Page not found"
          label="Website help"
          copy="This page may have moved or the address may be incorrect."
        />
        <Reading>
          <Link href="/" className={`${primary} w-fit`}>
            Go to the homepage
            <Icon name="arrow" size={17} />
          </Link>
        </Reading>
      </main>
      <Footer nav={nav} />
    </>
  );
}
