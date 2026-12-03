"use client"

import Image from "next/image"
import { useState } from "react"
import {
  HiOutlineAcademicCap,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineCodeBracket,
  HiOutlineCpuChip,
  HiOutlineRectangleStack,
} from "react-icons/hi2"
import { SectionHeading, Wave } from "@/components/shared/portfolio-ui"
import { TechnologyIcon } from "@/components/shared/technology-icon"
import {
  projectTypes,
  readPublicProjects,
  safeProjectLink,
  type ProjectImage,
  type ProjectPage,
  type ProjectType,
} from "@/data/projects-api"
import { useProjectQuery } from "@/hooks/use-project-query"

const categoryIcons = {
  web: HiOutlineCodeBracket,
  ai: HiOutlineCpuChip,
  "full-stack": HiOutlineRectangleStack,
  academic: HiOutlineAcademicCap,
}

const categories = Object.keys(projectTypes) as ProjectType[]
function readPage(key: string, signal: AbortSignal) {
  const [category, page] = key.split(":")
  return readPublicProjects(category, Number(page), "", signal)
}

function ProjectCover({
  image: { src, width, height, crop, alt },
}: {
  image: ProjectImage
}) {
  return (
    <div
      className="project-image-clip"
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

export function ProjectsSection({
  initialPage,
  initialLoading = false,
}: {
  initialPage: ProjectPage | null
  initialLoading?: boolean
}) {
  const [selected, setSelected] = useState<ProjectType | "">("")
  const [page, setPage] = useState(1)
  const [requested, setRequested] = useState(false)
  const result = useProjectQuery(
    requested ? selected + ":" + page : null,
    readPage
  )
  const listing = requested ? result.data : initialPage
  const visibleProjects = listing?.items ?? []
  function category(value: ProjectType | "") {
    setSelected(value)
    setPage(1)
    setRequested(true)
  }
  function retry() {
    if (requested) result.retry()
    else setRequested(true)
  }

  return (
    <section
      id="projects"
      className="portfolio-section projects-section"
      aria-labelledby="projects-title"
    >
      <div className="portfolio-container">
        <SectionHeading
          id="projects-title"
          label="My Projects"
          title="Featured"
          accent="Projects"
          icon={HiOutlineRectangleStack}
          description="A selection of web applications, AI projects, and full-stack work."
        />
        <div
          className="project-filters"
          role="group"
          aria-label="Project categories"
        >
          {(["", ...categories] as const).map((key) => {
            const Icon = key ? categoryIcons[key] : null
            return (
              <button
                type="button"
                key={key}
                aria-pressed={selected === key}
                disabled={initialLoading}
                onClick={() => category(key)}
              >
                {Icon && <Icon aria-hidden="true" />}
                {key ? projectTypes[key] : "All Projects"}
              </button>
            )
          })}
        </div>
        <p className="sr-only" role="status">
          {visibleProjects.length}{" "}
          {visibleProjects.length === 1 ? "project" : "projects"} shown
        </p>
        {initialLoading || result.loading ? (
          <p className="text-center" role="status">
            Loading projects…
          </p>
        ) : !listing ? (
          <div className="text-center" role="alert">
            <p>Projects are temporarily unavailable.</p>
            <button
              className="portfolio-button portfolio-button--outline"
              type="button"
              onClick={retry}
            >
              Try again
            </button>
          </div>
        ) : !visibleProjects.length ? (
          <p className="text-center">No published projects in this category.</p>
        ) : null}
        <div className="projects-grid" key={selected + page}>
          {visibleProjects.map(
            ({
              slug,
              title,
              categories,
              description,
              shortDescription,
              technologies,
              image,
              links,
            }) => (
              <article key={slug} className="portfolio-card project-card">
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
                  <h3>{title}</h3>
                </div>
                <p>{shortDescription}</p>
                <ul className="project-stack" aria-label="Technology stack">
                  {technologies.map((item) => (
                    <li key={item}>
                      <TechnologyIcon name={item} />
                      {item}
                    </li>
                  ))}
                </ul>
                {description && description !== shortDescription && (
                  <details>
                    <summary>Project details</summary>
                    <p className="whitespace-pre-line">{description}</p>
                  </details>
                )}
                <div className="flex flex-wrap gap-2">
                  {links
                    .filter(
                      (link) => link.label.trim() && safeProjectLink(link.url)
                    )
                    .map(({ label, url }, index) => (
                      <a
                        key={index}
                        className="project-action project-custom-link"
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {label}{" "}
                        <HiOutlineArrowTopRightOnSquare aria-hidden="true" />
                      </a>
                    ))}
                </div>
              </article>
            )
          )}
        </div>
        {listing && (page > 1 || page * listing.limit < listing.total) && (
          <div className="mt-5 flex justify-center gap-3">
            <button
              className="portfolio-button portfolio-button--outline"
              disabled={page === 1}
              onClick={() => {
                setRequested(true)
                setPage(page - 1)
              }}
            >
              Previous
            </button>
            <button
              className="portfolio-button portfolio-button--outline"
              disabled={page * listing.limit >= listing.total}
              onClick={() => {
                setRequested(true)
                setPage(page + 1)
              }}
            >
              Next
            </button>
          </div>
        )}
      </div>
      <Wave />
    </section>
  )
}
