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
          description={
            records?.length
              ? "Engineering studies at Yangzhou University."
              : undefined
          }
        />
        {!records?.length && (
          <p className="text-center" role="status">
            {records
              ? "No academic records are available yet."
              : "Academic records are temporarily unavailable."}
          </p>
        )}
        {!!records?.length && (
          <ol className="education-grid">
            {records.map(
              (
                {
                  id,
                  degree,
                  institution,
                  current,
                  duration,
                  description,
                  logo,
                },
                index
              ) => (
                <li
                  className="portfolio-card education-card"
                  key={id}
                  data-reveal
                  data-stagger={index}
                >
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
                    {duration && <span>{duration}</span>}
                  </div>
                  {description && <p>{description}</p>}
                </li>
              )
            )}
          </ol>
        )}
      </div>
    </section>
  )
}
