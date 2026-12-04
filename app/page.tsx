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
import { ScientificArticlesSection } from "@/components/sections/scientific-articles-section"
import { readInitialScientificArticles } from "@/data/scientific-articles-api"
import { SkillsSection } from "@/components/sections/skills-section"
import { HomepageScroll } from "@/components/layout/homepage-scroll"
import { homepageStatistics } from "@/data/homepage-statistics"
import { PortfolioMotion } from "@/components/shared/portfolio-motion"
import {
  publicCertificationListPath,
  readPublicCertificationList,
  type PublicCertificatePage,
} from "@/data/certifications-api"
import {
  publicDocumentsPath,
  readPublicDocuments,
  type PublicDocuments,
} from "@/data/documents-api"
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

async function ResolvedHero({
  data,
  scientific,
  education,
  documents,
  savedProfile,
}: {
  data: Promise<ProjectPage | null>
  scientific: Parameters<typeof homepageStatistics>[0]["scientific"]
  education: Parameters<typeof homepageStatistics>[0]["education"]
  documents: PublicDocuments | null
  savedProfile: PublicProfile | null
}) {
  return (
    <HeroSection
      metrics={homepageStatistics({
        projects: await data,
        scientific,
        education,
      })}
      documents={documents}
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

async function PublishedCertifications({
  data,
}: {
  data: Promise<PublicCertificatePage | null>
}) {
  return <CertificationsSection initialPage={await data} />
}

export default async function Page() {
  const projects = initialProjects()
  const scientificRequest = readInitialScientificArticles(backendOrigin())
  const experienceRequest = readPublicExperience(backendOrigin())
  const profileRequest = readPublicProfile(backendOrigin())
  const certifications = readPublicCertificationList(
    new URL(publicCertificationListPath(), backendOrigin()).href,
    AbortSignal.timeout(2500)
  ).catch(() => null)
  const documentsRequest = readPublicDocuments(
    new URL(publicDocumentsPath, backendOrigin()).href,
    AbortSignal.timeout(2500)
  ).catch(() => null)
  const education = await readPublicEducation(
    backendOrigin(),
    AbortSignal.timeout(2500)
  ).catch(() => null)
  const [documents, savedProfile] = await Promise.all([
    documentsRequest,
    profileRequest,
  ])
  const experience = await experienceRequest
  const scientific = await scientificRequest
  const showScientificArticles = !!scientific?.items.length
  const showExperience = !!experience?.length
  return (
    <HomepageScroll>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Navbar
        showExperience={showExperience}
        showScientificArticles={showScientificArticles}
      />
      <main id="main-content" tabIndex={-1}>
        <Suspense
          fallback={
            <HeroSection
              metrics={homepageStatistics({ scientific, education })}
              documents={documents}
              savedProfile={savedProfile}
            />
          }
        >
          <ResolvedHero
            data={projects}
            scientific={scientific}
            education={education}
            documents={documents}
            savedProfile={savedProfile}
          />
        </Suspense>
        <AboutSection savedProfile={savedProfile} />
        <EducationSection records={education} />
        {experience?.length ? <ExperienceSection records={experience} /> : null}
        <SkillsSection />
        {scientific?.items.length ? (
          <ScientificArticlesSection initialPage={scientific} />
        ) : null}
        <Suspense
          fallback={<ProjectsSection initialPage={null} initialLoading />}
        >
          <PublishedProjects data={projects} />
        </Suspense>
        <Suspense
          fallback={<CertificationsSection initialPage={null} initialLoading />}
        >
          <PublishedCertifications data={certifications} />
        </Suspense>
        <ContactSection documents={documents} savedProfile={savedProfile} />
      </main>
      <Footer
        documents={documents}
        savedProfile={savedProfile}
        showExperience={showExperience}
        showScientificArticles={showScientificArticles}
      />
      <PortfolioMotion />
    </HomepageScroll>
  )
}
