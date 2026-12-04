import Image from "next/image"
import { useRef } from "react"
import { FaGithub } from "react-icons/fa6"
import {
  HiOutlineArrowRight,
  HiOutlineArrowTopRightOnSquare,
  HiOutlinePlayCircle,
  HiOutlineXMark,
} from "react-icons/hi2"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { TechnologyIcon } from "@/components/shared/technology-icon"
import {
  projectTypes,
  safeProjectLink,
  type Project,
  type ProjectImage,
  type ProjectLink,
} from "@/data/projects-api"

function ProjectCover({
  image: { src, width, height, crop, alt },
  detail = false,
}: {
  image: ProjectImage
  detail?: boolean
}) {
  return (
    <div
      className={
        crop
          ? "project-image-clip"
          : "project-image-clip project-image-clip--full"
      }
      style={{
        aspectRatio: crop
          ? crop.width + " / " + crop.height
          : width + " / " + height,
      }}
    >
      <Image
        src={src}
        width={width}
        height={height}
        alt={alt}
        unoptimized={src.startsWith("https://")}
        sizes={
          crop
            ? "1360px"
            : detail
              ? "(max-width: 780px) 92vw, 740px"
              : "(max-width: 680px) 92vw, (max-width: 900px) 45vw, 31vw"
        }
        style={
          crop
            ? {
                width: (100 * width) / crop.width + "%",
                left: (-100 * crop.x) / crop.width + "%",
                top: (-100 * crop.y) / crop.height + "%",
                transformOrigin:
                  (100 * (crop.x + crop.width / 2)) / width +
                  "% " +
                  (100 * (crop.y + crop.height / 2)) / height +
                  "%",
              }
            : { width: "100%", left: 0, top: 0 }
        }
      />
    </div>
  )
}

function ProjectStack({
  technologies,
}: {
  technologies: Project["technologies"]
}) {
  if (!technologies.length) return null

  return (
    <ul className="project-stack" aria-label="Technology stack">
      {technologies.map((technology) => (
        <li key={technology}>
          <TechnologyIcon name={technology} />
          {technology}
        </li>
      ))}
    </ul>
  )
}

function ProjectActions({ links }: { links: ProjectLink[] }) {
  if (!links.length) return null

  return (
    <ul className="project-actions" aria-label="Project links">
      {links.map(({ label, url }, index) => {
        const Icon = /\bgithub\b/i.test(label)
          ? FaGithub
          : /\bvideo\b/i.test(label)
            ? HiOutlinePlayCircle
            : HiOutlineArrowTopRightOnSquare

        return (
          <li key={index}>
            <a
              className="project-link"
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}

export function ProjectCard({ project }: { project: Project }) {
  const {
    title,
    categories,
    description,
    shortDescription,
    technologies,
    image,
    featured,
  } = project
  const links = project.links.filter(
    ({ label, url }) => label.trim() && safeProjectLink(url)
  )
  const fullDescription = description.trim() || shortDescription
  const closeButton = useRef<HTMLButtonElement>(null)

  return (
    <Dialog>
      <article className="portfolio-card project-card">
        <div className="project-image">
          {image && <ProjectCover image={image} />}
          {categories[0] && (
            <span
              className={
                image
                  ? "project-category"
                  : "project-category project-category-without-image"
              }
            >
              {projectTypes[categories[0]]}
            </span>
          )}
        </div>
        <div className="project-heading">
          <h3>
            <DialogTrigger
              className="project-card-trigger"
              aria-label={`View details for ${title}`}
            >
              {title}
              <HiOutlineArrowRight aria-hidden="true" />
            </DialogTrigger>
          </h3>
        </div>
        <p>{shortDescription}</p>
        <ProjectStack technologies={technologies} />
        <ProjectActions links={links} />
      </article>
      <DialogContent
        className="project-dialog"
        showCloseButton={false}
        initialFocus={closeButton}
      >
        <div className="project-dialog-header">
          <div>
            {(categories.length > 0 || featured) && (
              <div className="project-dialog-badges">
                {categories.map((category) => (
                  <span key={category}>{projectTypes[category]}</span>
                ))}
                {featured && (
                  <span className="project-dialog-featured">Featured</span>
                )}
              </div>
            )}
            <DialogTitle className="project-dialog-title">{title}</DialogTitle>
          </div>
          <DialogClose className="project-dialog-close" ref={closeButton}>
            <HiOutlineXMark aria-hidden="true" />
            <span>Close</span>
          </DialogClose>
        </div>
        {shortDescription && (
          <DialogDescription className="sr-only">
            {shortDescription}
          </DialogDescription>
        )}
        <div
          className="project-dialog-body"
          role="region"
          aria-label="Project details"
          tabIndex={0}
        >
          {image && (
            <div className="project-dialog-cover">
              <ProjectCover image={image} detail />
            </div>
          )}
          {fullDescription && (
            <p className="project-dialog-description">{fullDescription}</p>
          )}
          {!!technologies.length && (
            <section>
              <h3>Technology stack</h3>
              <ProjectStack technologies={technologies} />
            </section>
          )}
          {!!links.length && (
            <section>
              <h3>Project links</h3>
              <ProjectActions links={links} />
            </section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
