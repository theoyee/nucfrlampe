import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import Icon from "@/components/ui/Icon";
import { buildMetadata } from "@/lib/seo";
import { outline, panel, primary } from "@/lib/styles";
import { getSectorBySlug, getSectors } from "@/services/content";

export const dynamicParams = true;

export async function generateStaticParams() {
  const sectors = await getSectors();
  return sectors.map((sector) => ({ slug: sector.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const sector = await getSectorBySlug(slug);

  if (!sector) {
    return buildMetadata({
      title: "Sector not found",
      path: `/sectors/${slug}/`,
      noIndex: true,
    });
  }

  return buildMetadata({
    title: `${sector.name} sector`,
    description: sector.description,
    path: `/sectors/${sector.slug}/`,
  });
}

export default async function SectorDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const sector = await getSectorBySlug(slug);

  if (!sector) {
    notFound();
  }

  return (
    <>
      <PageIntro
        title={sector.name}
        label="Our sectors"
        copy={sector.description}
        backHref="/sectors/"
        backLabel="All sectors"
      />

      <Reading maxWidth="100%">
        <div className="space-y-8">
          <section data-reveal-card className={panel}>
            <div className="flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-control bg-mist text-union">
                <Icon name={sector.icon} size={25} />
              </span>

              <div>
                <span className="text-caption uppercase tracking-wider text-muted">
                  Industry profile
                </span>
                <h2 className="text-card-title font-bold">
                  About the {sector.name} sector
                </h2>
              </div>
            </div>

            <p className="mt-5 max-w-3xl text-body leading-7 text-muted">
              {sector.overview}
            </p>

            <div className="mt-6">
              <h3 className="font-bold text-ink">Key industrial activities</h3>

              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {sector.activities.map((activity) => (
                  <li
                    key={activity}
                    className="flex items-start gap-3 rounded-control bg-mist p-3 text-body"
                  >
                    <Icon
                      name="check"
                      size={17}
                      className="mt-0.5 shrink-0 text-union"
                    />
                    <span>{activity}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section data-reveal-card className={panel}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="text-caption font-semibold uppercase tracking-wider text-union">
                  Industry directory
                </span>

                <h2 className="mt-2 text-section-title font-bold">
                  Companies in the {sector.name} sector
                </h2>

                <p className="mt-2 max-w-2xl text-body text-muted">
                  An initial directory of identified companies and industrial
                  operators in this sector.
                </p>
              </div>

              <span className="w-fit rounded-full bg-mist px-3 py-2 text-caption font-semibold text-union">
                {sector.companies.length} listed
              </span>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[650px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-rule bg-mist">
                    <th className="p-4 text-caption font-semibold">Company</th>
                    <th className="p-4 text-caption font-semibold">Location</th>
                    <th className="p-4 text-caption font-semibold">
                      Products / Activities
                    </th>
                    <th className="p-4 text-caption font-semibold">Website</th>
                  </tr>
                </thead>

                <tbody>
                  {sector.companies.map((company) => (
                    <tr
                      key={company.name}
                      className="border-b border-rule last:border-0 hover:bg-mist/50"
                    >
                      <td className="p-4 align-top">
                        <span className="font-semibold text-ink">
                          {company.name}
                        </span>
                      </td>

                      <td className="p-4 align-top text-body text-muted">
                        {company.location}
                      </td>

                      <td className="p-4 align-top text-body text-muted">
                        {company.products}
                      </td>

                      <td className="p-4 align-top">
                        {company.website ? (
                          <a
                            href={company.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-caption font-semibold text-union hover:underline"
                          >
                            Visit website
                            <Icon name="external-link" size={13} />
                          </a>
                        ) : (
                          <span className="text-caption text-muted">
                            Not available
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-4 text-caption leading-6 text-muted">
              This directory is indicative and does not constitute an official
              list of NUCFRLANMPE members or affiliated workplaces. Company
              details should be verified before publication.
            </p>
          </section>

          <section data-reveal-card className={`${panel} bg-mist`}>
            <div className="max-w-2xl">
              <span className="text-caption font-semibold uppercase tracking-wider text-union">
                Worker support
              </span>

              <h2 className="mt-2 text-section-title font-bold">
                Working in the {sector.name} industry?
              </h2>

              <p className="mt-3 text-body leading-7 text-muted">
                Find your nearest union branch, access relevant resources and
                learn more about the services available to workers in your
                industry.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                <Link href="/branches/" className={primary}>
                  Find my branch
                  <Icon name="arrow" size={17} />
                </Link>

                <Link href="/resources/" className={outline}>
                  Browse documents
                </Link>

                <Link href="/member-services/" className={outline}>
                  Member services
                </Link>
              </div>
            </div>
          </section>
        </div>
      </Reading>
    </>
  );
}
