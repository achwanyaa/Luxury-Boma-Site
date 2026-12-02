import TourFrame from "@/components/TourFrame";
import type { Project } from "@/lib/content";

export default function ProjectCard({ project, priority = false }: { project: Project; priority?: boolean }) {
  return (
    <article>
      <TourFrame url={project.tourUrl} title={project.title} image={project.image} priority={priority} />
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <div>
          <h3 className="font-display text-2xl text-cream">{project.title}</h3>
          <p className="mt-0.5 text-sm text-mute">
            {project.client} · {project.place}
          </p>
        </div>
        <a href={project.tourUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 py-1 text-sm text-gold hover:text-cream">
          Open full screen
        </a>
      </div>
    </article>
  );
}
