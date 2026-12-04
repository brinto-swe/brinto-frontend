import type { PublicProfile } from "@/data/profile-contact-api"
import {
  HiOutlineAcademicCap,
  HiOutlineCheckBadge,
  HiOutlineBriefcase,
  HiOutlineCodeBracket,
  HiOutlineDocumentText,
  HiOutlineEnvelope,
  HiOutlineFolder,
  HiOutlineHeart,
  HiOutlineHome,
  HiOutlineMapPin,
  HiOutlinePhone,
  HiOutlineUser,
} from "react-icons/hi2"
import { Brand, SocialLinks, Wave } from "@/components/shared/portfolio-ui"
import { portfolioNavigation } from "@/data/navigation"
import { profile } from "@/data/portfolio"
import { banglaNavigation } from "@/data/blog/copy"
import { DocumentLinks } from "@/components/shared/document-links"
import type { PublicDocuments } from "@/data/documents-api"
import type { Language } from "@/data/blog/schema"

const footerIcons = {
  Home: HiOutlineHome,
  About: HiOutlineUser,
  Education: HiOutlineAcademicCap,
  Experience: HiOutlineBriefcase,
  "Scientific Articles": HiOutlineDocumentText,
  Skills: HiOutlineCodeBracket,
  Projects: HiOutlineFolder,
  Certifications: HiOutlineCheckBadge,
  Blogs: HiOutlineDocumentText,
  Contact: HiOutlineEnvelope,
}

export function Footer({
  blogLanguage,
  showExperience = false,
  showScientificArticles = false,
  documents = null,
  savedProfile,
}: {
  blogLanguage?: Language
  showExperience?: boolean
  showScientificArticles?: boolean
  documents?: PublicDocuments | null
  savedProfile?: PublicProfile | null
}) {
  const navigation = portfolioNavigation(showExperience, showScientificArticles)
  const bangla = blogLanguage === "bn"
  const home = blogLanguage ? "/" : ""
  const projectsIndex = navigation.findIndex(({ href }) => href === "#projects")
  const linkGroups = [
    navigation.slice(0, projectsIndex),
    navigation.slice(projectsIndex),
  ]
  return (
    <footer className="portfolio-footer" data-view-motion>
      <Wave className="footer-wave footer-wave--top" />
      <div className="portfolio-container footer-content">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand
              footer
              href={`${home}#home`}
              label={bangla ? "Brinto.dev হোম" : undefined}
            />
            <p>
              {savedProfile?.bio ||
                (bangla
                  ? "ফুল-স্ট্যাক ডেভেলপার ও এআই গবেষক। আধুনিক ওয়েব অ্যাপ তৈরি করি এবং কৃত্রিম বুদ্ধিমত্তার ব্যবহারিক প্রয়োগ নিয়ে কাজ করি।"
                  : "Full-stack developer and AI researcher building modern, scalable web applications and exploring practical uses of artificial intelligence.")}
            </p>
          </div>
          {(bangla ? ["দ্রুত লিংক", "আরও"] : ["Quick Links", "More"]).map(
            (title, index) => (
              <nav className="footer-column" key={title} aria-label={title}>
                <h2>{title}</h2>
                <ul>
                  {linkGroups[index].map(({ label, href }) => {
                    const Icon = footerIcons[label]
                    return (
                      <li key={href}>
                        <a
                          href={href.startsWith("#") ? `${home}${href}` : href}
                          aria-current={
                            blogLanguage && href === "/blogs"
                              ? "page"
                              : undefined
                          }
                        >
                          <Icon aria-hidden="true" />
                          {bangla ? banglaNavigation[label] : label}
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </nav>
            )
          )}
          <div className="footer-column footer-contact">
            <h2>{bangla ? "যোগাযোগ" : "Get in Touch"}</h2>
            <ul>
              <li>
                <HiOutlineEnvelope aria-hidden="true" />
                {savedProfile?.email ? (
                  <a
                    className="[overflow-wrap:anywhere]"
                    href={`mailto:${savedProfile?.email}`}
                  >
                    {savedProfile?.email}
                  </a>
                ) : (
                  <a href={`${home}#contact`}>
                    {bangla ? "যোগাযোগ ফর্ম" : "Contact form"}
                  </a>
                )}
              </li>
              {savedProfile?.phone && (
                <li>
                  <HiOutlinePhone aria-hidden="true" />
                  <a href={`tel:${savedProfile.phone.replace(/[^+\d]/g, "")}`}>
                    {savedProfile.phone}
                  </a>
                </li>
              )}
              <li>
                <HiOutlineMapPin aria-hidden="true" />
                {savedProfile?.location ||
                  (bangla ? "ইয়াংঝৌ, চীন" : profile.location)}
              </li>
            </ul>
            <DocumentLinks documents={documents} compact />
            <SocialLinks language={blogLanguage} profile={savedProfile} />
          </div>
        </div>
        <div className="footer-bottom">
          <p>
            ©{" "}
            {new Intl.NumberFormat(bangla ? "bn-BD" : "en", {
              useGrouping: false,
            }).format(new Date().getFullYear())}{" "}
            Brinto.dev. {bangla ? "সর্বস্বত্ব সংরক্ষিত।" : "All rights reserved."}
          </p>
          <p>
            <HiOutlineHeart aria-hidden="true" />{" "}
            {bangla
              ? "Next.js, React, Tailwind CSS ও MongoDB দিয়ে তৈরি"
              : "Built with Next.js, React, Tailwind CSS & MongoDB"}
          </p>
        </div>
      </div>
      <Wave className="footer-wave footer-wave--bottom" />
    </footer>
  )
}
