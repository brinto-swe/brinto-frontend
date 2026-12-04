import type { PublicProfile } from "@/data/profile-contact-api"
import {
  HiOutlineBriefcase,
  HiOutlineEnvelope,
  HiOutlineMapPin,
  HiOutlinePhone,
} from "react-icons/hi2"
import { SectionHeading, SocialLinks } from "@/components/shared/portfolio-ui"
import { ContactForm } from "@/components/sections/contact-form"
import { DocumentLinks } from "@/components/shared/document-links"
import type { PublicDocuments } from "@/data/documents-api"
import { profile } from "@/data/portfolio"

export function ContactSection({
  documents = null,
  savedProfile,
}: {
  documents?: PublicDocuments | null
  savedProfile?: PublicProfile | null
}) {
  return (
    <section
      id="contact"
      className="portfolio-section contact-section"
      aria-labelledby="contact-title"
    >
      <div className="portfolio-container">
        <SectionHeading
          id="contact-title"
          label="Contact Me"
          title="Get in"
          accent="Touch"
          icon={HiOutlineEnvelope}
          description="Have a project, an opportunity, or a question? I’d like to hear from you."
        />
        <div className="contact-layout">
          <div className="contact-details" data-reveal>
            <h3>
              Let’s <span>Connect</span>
            </h3>
            <p>I’m open to collaborating on web development and AI projects.</p>
            <dl>
              {savedProfile?.email && (
                <div>
                  <span className="icon-tile">
                    <HiOutlineEnvelope aria-hidden="true" />
                  </span>
                  <div>
                    <dt>Email</dt>
                    <dd className="[overflow-wrap:anywhere]">
                      <a href={`mailto:${savedProfile.email}`}>
                        {savedProfile.email}
                      </a>
                    </dd>
                  </div>
                </div>
              )}
              {savedProfile?.phone && (
                <div>
                  <span className="icon-tile">
                    <HiOutlinePhone aria-hidden="true" />
                  </span>
                  <div>
                    <dt>Phone</dt>
                    <dd>
                      <a
                        href={`tel:${savedProfile.phone.replace(/[^+\d]/g, "")}`}
                      >
                        {savedProfile.phone}
                      </a>
                    </dd>
                  </div>
                </div>
              )}
              <div>
                <span className="icon-tile">
                  <HiOutlineMapPin aria-hidden="true" />
                </span>
                <div>
                  <dt>Location</dt>
                  <dd>{savedProfile?.location || profile.location}</dd>
                </div>
              </div>
              <div>
                <span className="icon-tile">
                  <HiOutlineBriefcase aria-hidden="true" />
                </span>
                <div>
                  <dt>Open to</dt>
                  <dd>{profile.openTo}</dd>
                </div>
              </div>
            </dl>
            <DocumentLinks documents={documents} compact />
            <div className="contact-socials">
              <SocialLinks profile={savedProfile} heading="Find Me On" />
            </div>
          </div>
          <ContactForm />
        </div>
      </div>
    </section>
  )
}
