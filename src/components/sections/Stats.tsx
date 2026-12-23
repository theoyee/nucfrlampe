import type { UnionStat } from "@/types/site";
import { wrap } from "@/lib/styles";

export default function Stats({ stats }: { stats: UnionStat[] }) {
  return (
    <section
      aria-label="The union at a glance"
      className={`${wrap} py-10 sm:py-12`}
    >
      <dl
        data-reveal-group
        className="grid grid-cols-2 divide-rule border-y border-rule sm:grid-cols-4 sm:divide-x"
      >
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            data-reveal-item
            className={`flex flex-col-reverse items-start gap-1.5 px-2 py-4 sm:items-center sm:p-5 ${
              i < 4 ? "max-sm:border-b max-sm:border-rule" : ""
            }`}
          >
            <dt className="text-label font-medium text-muted">{stat.label}</dt>
            <dd
              className={`flex min-h-10 items-center font-display font-bold leading-none tracking-[-0.035em] text-union ${
                i < 4 ? "text-[36px]" : "text-[16px] sm:text-[19px]"
              }`}
            >
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
