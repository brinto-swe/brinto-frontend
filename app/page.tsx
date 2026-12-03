import type { Metadata } from "next"
import { Suspense } from "react"
import { Footer } from "@/components/layout/footer"
import { Navbar } from "@/components/layout/navbar"
import { AboutSection } from "@/components/sections/about-section"
import { CertificationsSection } from "@/components/sections/certifications-section"
import { ContactSection } from "@/components/sections/contact-section"
import { EducationSection } from "@/components/sections/education-section"
import { ExperienceSection } from "@/components/sections/experience-section"
import { experience } from "@/data/experience"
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

async function ProjectsMetric({ data }: { data: Promise<ProjectPage | null> }) {
  return <HeroSection featuredProjects={(await data)?.featuredTotal} />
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
  const education = await readPublicEducation(
    backendOrigin(),
    AbortSignal.timeout(2500)
  ).catch(() => null)
  return (
    <div className="portfolio">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <Suspense fallback={<HeroSection />}>
          <ProjectsMetric data={projects} />
        </Suspense>
        <AboutSection />
        <EducationSection records={education} />
        <ExperienceSection records={experience} />
        <SkillsSection />
        <Suspense
          fallback={<ProjectsSection initialPage={null} initialLoading />}
        >
          <PublishedProjects data={projects} />
        </Suspense>
        <CertificationsSection />
        <ContactSection />
      </main>
      <Footer />
      <PortfolioMotion />
    </div>
  )
}
