import Image from "next/image"
import { HiOutlineBriefcase } from "react-icons/hi2"
import { SectionHeading } from "@/components/shared/portfolio-ui"
import type { Experience } from "@/data/experience"

export function ExperienceSection({
  records,
}: {
  records: readonly Experience[]
}) {
  if (!records.length) return null

  return (
    <section
      id="experience"
      className="portfolio-section experience-section"
      aria-labelledby="experience-title"
    >
      <div className="portfolio-container">
        <SectionHeading
          id="experience-title"
          label="Experience"
          title="Professional"
          accent="Experience"
          icon={HiOutlineBriefcase}
        />
        <ol className="experience-timeline">
          {records.map(
            (
              {
                company,
                position,
                employmentType,
                location,
                start,
                end,
                description,
                details,
                logoUrl,
              },
              index
            ) => (
              <li
                key={`${company}-${position}-${start}`}
                className="portfolio-card education-card"
                data-reveal
                data-stagger={index % 3}
              >
                <div className="academic-card-header">
                  <span className="icon-tile academic-logo">
                    {logoUrl ? (
                      <Image src={logoUrl} alt="" fill unoptimized />
                    ) : (
                      <HiOutlineBriefcase aria-hidden="true" />
                    )}
                  </span>
                  <div>
                    <p className="education-institution">{company}</p>
                    <h3>{position}</h3>
                  </div>
                </div>
                <p className="academic-meta">
                  {[employmentType, location, `${start} – ${end}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p>{description}</p>
                {!!details?.length && (
                  <ul className="experience-details">
                    {details.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                )}
              </li>
            )
          )}
        </ol>
      </div>
    </section>
  )
}
