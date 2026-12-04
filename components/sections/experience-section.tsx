import { HiOutlineBriefcase } from "react-icons/hi2"
import { SectionHeading } from "@/components/shared/portfolio-ui"
import {
  formatExperienceMonth,
  type PublicExperience,
} from "@/data/experience-api"

export function ExperienceSection({
  records,
}: {
  records: readonly PublicExperience[]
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
                id,
                company,
                position,
                employmentType,
                location,
                startDate,
                endDate,
                current,
                description,
                technologies,
              },
              index
            ) => (
              <li
                key={id}
                className="portfolio-card education-card"
                data-reveal
                data-stagger={index % 3}
              >
                <div className="academic-card-header">
                  <span className="icon-tile academic-logo">
                    <HiOutlineBriefcase aria-hidden="true" />
                  </span>
                  <div>
                    <p className="education-institution">{company}</p>
                    <h3>{position}</h3>
                  </div>
                </div>
                <p className="academic-meta">
                  {[
                    employmentType,
                    location,
                    [
                      formatExperienceMonth(startDate),
                      current
                        ? "Present"
                        : endDate && formatExperienceMonth(endDate),
                    ]
                      .filter(Boolean)
                      .join(" – "),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="[overflow-wrap:anywhere] whitespace-pre-wrap">
                  {description}
                </p>
                {technologies.length > 0 && (
                  <ul className="experience-details">
                    {technologies.map((detail) => (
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
