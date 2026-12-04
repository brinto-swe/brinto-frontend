import {
  readPublicProfile,
  type PublicProfile,
} from "@/data/profile-contact-api"
import type { Metadata } from "next"
import { Suspense } from "react"
import { Footer } from "@/components/layout/footer"
import { Navbar } from "@/components/layout/navbar"
import { AboutSection } from "@/components/sections/about-section"
import { CertificationsSection } from "@/components/sections/certifications-section"
import { ContactSection } from "@/components/sections/contact-section"
import { EducationSection } from "@/components/sections/education-section"
import { ExperienceSection } from "@/components/sections/experience-section"
import { readPublicExperience } from "@/data/experience-api"
import { HeroSection } from "@/components/sections/hero-section"
import { ProjectsSection } from "@/components/sections/projects-section"
import { SkillsSection } from "@/components/sections/skills-section"
import { PortfolioMotion } from "@/components/shared/portfolio-motion"
import { readPublicEducation } from "@/data/education-api"
import { readPublicProjects, type ProjectPage } from "@/data/projects-api"
import { backendOrigin } from "@/lib/backend-origin"
import "./portfolio.css"

export const metadata: Metadata = {
  title: "Brinto.dev | K M Mozaddedul Islam",
  description:
    "Portfolio of K M Mozaddedul Islam (Brinto), a software engineer, AI researcher, and full-stack developer.",
}

export const dynamic = "force-dynamic"

async function initialProjects() {
  try {
    return await readPublicProjects("", 1, backendOrigin())
  } catch {
    return null
  }
}

async function ProjectsMetric({
  data,
  savedProfile,
}: {
  data: Promise<ProjectPage | null>
  savedProfile: PublicProfile | null
}) {
  return (
    <HeroSection
      featuredProjects={(await data)?.featuredTotal}
      savedProfile={savedProfile}
    />
  )
}

async function PublishedProjects({
  data,
}: {
  data: Promise<ProjectPage | null>
}) {
  return <ProjectsSection initialPage={await data} />
}

export default async function Page() {
  const projects = initialProjects()
  const experienceRequest = readPublicExperience(backendOrigin())
  const profileRequest = readPublicProfile(backendOrigin())
  const education = await readPublicEducation(
    backendOrigin(),
    AbortSignal.timeout(2500)
  ).catch(() => null)
  const savedProfile = await profileRequest
  const experience = await experienceRequest
  const showExperience = !!experience?.length
  return (
    <div className="portfolio">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Navbar showExperience={showExperience} />
      <main id="main-content" tabIndex={-1}>
        <Suspense fallback={<HeroSection savedProfile={savedProfile} />}>
          <ProjectsMetric data={projects} savedProfile={savedProfile} />
        </Suspense>
        <AboutSection savedProfile={savedProfile} />
        <EducationSection records={education} />
        {experience?.length ? <ExperienceSection records={experience} /> : null}
        <SkillsSection />
        <Suspense
          fallback={<ProjectsSection initialPage={null} initialLoading />}
        >
          <PublishedProjects data={projects} />
        </Suspense>
        <CertificationsSection />
        <ContactSection savedProfile={savedProfile} />
      </main>
      <Footer savedProfile={savedProfile} showExperience={showExperience} />
      <PortfolioMotion />
    </div>
  )
}
