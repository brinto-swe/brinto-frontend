import type { IconType } from "react-icons"
import {
  FaDiscord,
  FaGithub,
  FaLinkedinIn,
  FaMedium,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6"
import { HiOutlineCodeBracket, HiOutlineGlobeAlt } from "react-icons/hi2"
import { socialLabels, type PublicProfile } from "@/data/profile-contact-api"
import { SocialContactDialog } from "./social-contact-dialog"
import type { Language } from "@/data/blog/schema"

const socialIcons: Record<string, IconType> = {
  GitHub: FaGithub,
  LinkedIn: FaLinkedinIn,
  YouTube: FaYoutube,
  Medium: FaMedium,
  X: FaXTwitter,
  Discord: FaDiscord,
}

export function Brand({
  footer = false,
  href = "#home",
  fullName = footer,
  label = "Brinto.dev home",
  onClick,
}: {
  footer?: boolean
  href?: string
  fullName?: boolean
  label?: string
  onClick?: () => void
}) {
  return (
    <a
      className="portfolio-brand"
      href={href}
      aria-label={label}
      onClick={onClick}
    >
      <span className="brand-mark">
        <HiOutlineCodeBracket aria-hidden="true" />
      </span>
      <span>
        Brinto<span className="brand-accent">{fullName ? ".dev" : "."}</span>
      </span>
    </a>
  )
}

export function SectionHeading({
  id,
  label,
  title,
  accent,
  description,
  icon: Icon,
  align = "center",
}: {
  id: string
  label: string
  title: string
  accent: string
  description?: string
  icon: IconType
  align?: "left" | "center"
}) {
  return (
    <div className={`section-heading section-heading--${align}`}>
      <span className="section-label">
        <Icon aria-hidden="true" /> {label}
      </span>
      <h2 id={id}>
        {title} <span>{accent}</span>
      </h2>
      <span className="heading-rule" aria-hidden="true" />
      {description && <p>{description}</p>}
    </div>
  )
}

export function SocialLinks({
  language = "en",
  profile,
  heading,
}: {
  language?: Language
  profile?: PublicProfile | null
  heading?: string
}) {
  const links = (
    Object.keys(socialLabels) as (keyof typeof socialLabels)[]
  ).flatMap((key) =>
    profile?.[key] ? [{ label: socialLabels[key], url: profile[key] }] : []
  )
  if (
    !links.length &&
    !profile?.whatsappQr &&
    !profile?.wechatQr &&
    !profile?.qqNumber
  )
    return null
  return (
    <>
      {heading && <h4>{heading}</h4>}
      <ul
        className="social-links"
        aria-label={
          language === "bn" ? "সামাজিক যোগাযোগের প্রোফাইল" : "Social profiles"
        }
      >
        {links.map(({ label, url }) => {
          const Icon = socialIcons[label] ?? HiOutlineGlobeAlt
          return (
            <li key={label}>
              <a
                href={url}
                aria-label={label}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon aria-hidden="true" />
              </a>
            </li>
          )
        })}
        {profile?.whatsappQr && (
          <li>
            <SocialContactDialog
              platform="WhatsApp"
              language={language}
              qr={profile.whatsappQr}
              number={profile.whatsappPhone}
            />
          </li>
        )}
        {profile?.wechatQr && (
          <li>
            <SocialContactDialog
              platform="WeChat"
              language={language}
              qr={profile.wechatQr}
            />
          </li>
        )}
        {profile?.qqNumber && (
          <li>
            <SocialContactDialog
              platform="QQ"
              language={language}
              number={profile.qqNumber}
            />
          </li>
        )}
      </ul>
    </>
  )
}

export function Wave({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`portfolio-wave ${className}`}
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        className="wave-back"
        d="M0 46C165 3 219 117 430 96C625 77 680 1 881 36C1074 70 1168 117 1440 26V120H0Z"
      />
      <path
        className="wave-front"
        d="M0 70C190 8 290 133 539 108C700 92 763 42 917 51C1103 63 1177 130 1440 53V120H0Z"
      />
    </svg>
  )
}
