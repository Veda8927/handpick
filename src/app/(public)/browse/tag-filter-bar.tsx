import Link from "next/link";
import type { ServiceTag } from "@/lib/taxonomy/types";

interface Props {
  tags: ServiceTag[];
  activeSlug: string | null;
  baseParams: Record<string, string | undefined>;
}

function buildHref(baseParams: Record<string, string | undefined>, tagSlug: string | null) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(baseParams)) {
    if (v && k !== "tag") params.set(k, v);
  }
  if (tagSlug) params.set("tag", tagSlug);
  const qs = params.toString();
  return qs ? `/browse?${qs}` : "/browse";
}

export default function TagFilterBar({ tags, activeSlug, baseParams }: Props) {
  return (
    <div className="-mx-4 sm:-mx-6 lg:-mx-8">
      <div className="flex gap-2 overflow-x-auto px-4 pb-1 sm:px-6 lg:px-8 scrollbar-hide">
        <Link
          href={buildHref(baseParams, null)}
          className={`inline-flex min-h-[36px] shrink-0 items-center rounded-full border px-3.5 text-[13px] font-medium transition ${
            activeSlug === null
              ? "border-[#1a2332] bg-[#1a2332] text-white"
              : "border-[#E3EBF2] bg-white text-[#1a2332] hover:border-[#1a2332]"
          }`}
        >
          All services
        </Link>
        {tags.map((t) => {
          const active = t.slug === activeSlug;
          return (
            <Link
              key={t.id}
              href={buildHref(baseParams, t.slug)}
              className={`inline-flex min-h-[36px] shrink-0 items-center rounded-full border px-3.5 text-[13px] font-medium transition ${
                active
                  ? "border-[#1a2332] bg-[#1a2332] text-white"
                  : "border-[#E3EBF2] bg-white text-[#1a2332] hover:border-[#1a2332]"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
