import Link from "next/link";
import type { QuickAction } from "@/types/site";
import Icon from "@/components/ui/Icon";
import { wrap } from "@/lib/styles";

export default function Actions({
  actions,
  overlap = false,
}: {
  actions: QuickAction[];
  overlap?: boolean;
}) {
  return (
    <section
      aria-label="Quick actions"
      className={`${wrap} relative ${overlap ? "z-10 -mt-13 sm:-mt-14" : ""}`}
    >
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {actions.map((action) => {
          const urgent = action.icon === "alert";
          return (
            <Link
              key={action.label}
              href={action.href}
              data-reveal-card
              className={`group flex min-h-[150px] flex-col rounded-card border border-rule bg-white p-3.5 shadow-card transition-colors hover:border-union sm:p-5 ${
                urgent ? "hover:border-urgent" : ""
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span
                  className={`grid size-10 place-items-center rounded-control ${
                    urgent ? "bg-[#fbeae7] text-urgent" : "bg-mist text-union"
                  }`}
                >
                  <Icon name={action.icon} size={21} />
                </span>
                <span className={urgent ? "text-urgent" : "text-union"}>
                  <Icon name="arrow" size={19} />
                </span>
              </div>
              <h3 className="font-display text-[17px] font-bold leading-tight tracking-[-0.025em] sm:text-[19px]">
                {action.label}
              </h3>
              <p className="mt-1.5 text-label leading-snug text-muted">
                {action.text}
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
