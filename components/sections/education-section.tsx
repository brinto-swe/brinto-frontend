import Image from "next/image"
import { HiOutlineAcademicCap, HiOutlineBookOpen } from "react-icons/hi2"
import { SectionHeading } from "@/components/shared/portfolio-ui"
import type { PublicEducation } from "@/data/education-api"

export function EducationSection({
  records,
}: {
  records: PublicEducation[] | null
}) {
  return (
    <section
      id="education"
      className="portfolio-section education-section"
      aria-labelledby="education-title"
    >
      <div className="portfolio-container">
        <SectionHeading
          id="education-title"
          label="Education"
          title="Academic"
          accent="Background"
          icon={HiOutlineAcademicCap}
        />
        {!records?.length && (
          <p className="text-center" role="status">
            {records
              ? "No academic records are available yet."
              : "Academic records are temporarily unavailable."}
          </p>
        )}
        {!!records?.length && (
          <ol className="education-timeline">
            {records.map(
              (
                {
                  id,
                  degree,
                  institution,
                  current,
                  department,
                  start,
                  end,
                  duration,
                  description,
                  research,
                  logo,
                },
                index
              ) => (
                <li
                  className="education-timeline-entry"
                  key={id}
                  data-reveal
                  data-stagger={index % 3}
                >
                  <span
                    className="education-timeline-node"
                    aria-hidden="true"
                  />
                  <div className="portfolio-card education-card education-timeline-card">
                    <div className="academic-card-header">
                      <span className="icon-tile academic-logo">
                        {logo ? (
                          <Image src={logo.imageUrl} alt="" fill unoptimized />
                        ) : (
                          <HiOutlineBookOpen aria-hidden="true" />
                        )}
                      </span>
                      <div>
                        <p className="education-institution">{institution}</p>
                        <h3>{degree}</h3>
                        {department && (
                          <p className="education-department">{department}</p>
                        )}
                      </div>
                    </div>
                    <div className="academic-meta">
                      {current !== undefined && (
                        <span
                          className={
                            current
                              ? "status-pill status-pill--current"
                              : "status-pill"
                          }
                        >
                          {current ? "In progress" : "Completed"}
                        </span>
                      )}
                      {(start || end || duration) && (
                        <span>
                          {[start, current && start ? "Present" : end]
                            .filter(Boolean)
                            .join(" – ") || duration}
                        </span>
                      )}
                    </div>
                    {description?.trim() && (
                      <p className="education-description">{description}</p>
                    )}
                    {research?.trim() && (
                      <p className="education-description">
                        <strong>Research interests</strong>
                        <br />
                        {research}
                      </p>
                    )}
                  </div>
                </li>
              )
            )}
          </ol>
        )}
      </div>
    </section>
  )
}
