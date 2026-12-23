import Image from "next/image";
import { siFacebook, siX } from "simple-icons";
import type { LeadershipMember } from "@/types/site";
import SectionHeading from "@/components/layout/SectionHeading";
import { wrap } from "@/lib/styles";

export default function LeadershipSection({
  leadership,
  showHeadingLink = true,
}: {
  leadership: LeadershipMember[];
  showHeadingLink?: boolean;
}) {
  return (
    <section className="border-y border-rule bg-white py-12 sm:py-16">
      <div className={wrap}>
        <SectionHeading
          label="National leadership"
          title="Union leadership"
          link={
            showHeadingLink
              ? {
                  href: "/leadership/",
                  text: "About our leadership",
                }
              : undefined
          }
        />

        <div id="leadership" className="grid scroll-mt-36 gap-4 md:grid-cols-2">
          {leadership.map((person) => (
            <article
              key={person.id}
              data-reveal-card
              className="flex overflow-hidden rounded-card border border-rule bg-paper"
            >
              <div className="relative min-h-[190px] w-[38%] shrink-0 overflow-hidden border-r border-rule bg-mist sm:min-h-[220px]">
                <Image
                  src={person.image}
                  alt={person.name}
                  fill
                  sizes="(max-width: 768px) 38vw, 230px"
                  referrerPolicy="no-referrer"
                  className="object-cover object-top"
                />
              </div>

              <div className="min-w-0 self-center p-4 sm:p-6">
                <p className="text-label font-semibold text-union">
                  {person.role}
                </p>

                <h3 className="mt-1 break-words text-[19px] font-bold tracking-[-0.03em] text-forest sm:text-card-title">
                  {person.name}
                </h3>

                <p className="mt-2 text-label leading-relaxed text-muted">
                  {person.biography}
                </p>

                {(person.social.facebook ||
                  person.social.x ||
                  person.social.linkedin) && (
                  <div className="mt-4 flex items-center gap-4">
                    {person.social.facebook && (
                      <a
                        href={person.social.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${person.name} on Facebook`}
                        className="text-forest hover:text-union"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="size-4 fill-current"
                          aria-hidden="true"
                        >
                          <path d={siFacebook.path} />
                        </svg>
                      </a>
                    )}

                    {person.social.x && (
                      <a
                        href={person.social.x}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${person.name} on X`}
                        className="text-forest hover:text-union"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="size-4 fill-current"
                          aria-hidden="true"
                        >
                          <path d={siX.path} />
                        </svg>
                      </a>
                    )}

                    {person.social.linkedin && (
                      <a
                        href={person.social.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${person.name} on LinkedIn`}
                        className="text-xs font-semibold text-forest hover:text-union hover:underline"
                      >
                        LinkedIn
                      </a>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
