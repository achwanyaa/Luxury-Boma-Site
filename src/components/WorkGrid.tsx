"use client";

import { useState } from "react";
import ProjectCard from "@/components/ProjectCard";
import { projects, sectors, type Sector } from "@/lib/content";

export default function WorkGrid() {
  const [sector, setSector] = useState<Sector | "all">("all");
  const shown = sector === "all" ? projects : projects.filter((p) => p.sector === sector);

  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter work by type">
        {sectors.map((s) => (
          <button key={s.id} type="button" onClick={() => setSector(s.id)} aria-pressed={sector === s.id} className={`chip ${sector === s.id ? "chip-on" : ""}`}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-2">
        {shown.map((p, i) => (
          <ProjectCard key={p.slug} project={p} priority={i < 2} />
        ))}
      </div>
    </>
  );
}
