"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Sector } from "@/types/site";
import type { PublicBranch } from "@/services/content";
import Icon from "@/components/ui/Icon";
import { field, outline, panel, primary } from "@/lib/styles";

export default function BranchFinder({
  sectors,
  branches = [],
}: {
  sectors: Sector[];
  branches?: PublicBranch[];
}) {
  const [searched, setSearched] = useState(false);
  const [location, setLocation] = useState("");
  const [sector, setSector] = useState("");

  const matches = useMemo(() => {
    if (branches.length === 0) return [];
    const term = location.trim().toLowerCase();
    const selectedSectorSlug =
      sectors.find((item) => item.name === sector)?.slug || "";

    return branches.filter((branch) => {
      const matchesLocation =
        !term ||
        branch.name.toLowerCase().includes(term) ||
        branch.state.toLowerCase().includes(term) ||
        branch.town.toLowerCase().includes(term) ||
        branch.address.toLowerCase().includes(term);
      const matchesSector =
        !selectedSectorSlug ||
        !branch.sectorSlug ||
        branch.sectorSlug === selectedSectorSlug;
      return matchesLocation && matchesSector;
    });
  }, [branches, location, sector, sectors]);

  return (
    <>
      <form
        data-reveal-card
        className={`${panel} grid gap-4`}
        onSubmit={(event) => {
          event.preventDefault();
          setSearched(true);
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-label font-semibold">
            Town or state
            <input
              className={field}
              type="search"
              placeholder="Enter a town or state"
              value={location}
              onChange={(event) => {
                setLocation(event.target.value);
                setSearched(false);
              }}
            />
          </label>
          <label className="grid gap-2 text-label font-semibold">
            Industry
            <select
              className={field}
              value={sector}
              onChange={(event) => {
                setSector(event.target.value);
                setSearched(false);
              }}
            >
              <option value="">All industries</option>
              {sectors.map((item) => (
                <option key={item.slug}>{item.name}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={primary}>
            <Icon name="search" size={17} />
            Find branches
          </button>
          {(location || sector || searched) && (
            <button
              type="button"
              className={outline}
              onClick={() => {
                setLocation("");
                setSector("");
                setSearched(false);
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      </form>

      {matches.length > 0 ? (
        <div aria-live="polite" className="grid gap-4">
          {matches.map((branch) => (
            <div key={branch.id} data-reveal-card className={panel}>
              <p className="text-caption font-semibold uppercase tracking-wider text-union">
                {branch.state}
                {branch.town ? ` · ${branch.town}` : ""}
              </p>
              <h2 className="mt-1 text-card-title font-bold">{branch.name}</h2>
              {branch.address ? (
                <p className="mt-2 text-body text-ink">{branch.address}</p>
              ) : null}
              {branch.description ? (
                <p className="mt-1.5 text-body leading-relaxed text-muted">
                  {branch.description}
                </p>
              ) : null}
              {(branch.phone || branch.email) && (
                <p className="mt-3 text-label font-medium text-forest">
                  {[branch.phone, branch.email].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div data-reveal-card aria-live="polite" className={panel}>
          <h2 className="text-card-title font-bold">
            {searched ? "No branch records available" : "Branch directory"}
          </h2>
          <p className="mt-2 text-body leading-relaxed text-muted">
            {searched && (location.trim() || sector)
              ? `No published records for ${[location.trim(), sector].filter(Boolean).join(" · ")}. `
              : ""}
            {branches.length === 0
              ? "The branch and zone directory has not been published. Ogun State is the location of the National Secretariat, not a branch result."
              : "Try another town, state, or industry filter."}
          </p>
          <Link href="/contact/" className={`${outline} mt-4`}>
            Secretariat contact information
            <Icon name="arrow" size={17} />
          </Link>
        </div>
      )}
    </>
  );
}
