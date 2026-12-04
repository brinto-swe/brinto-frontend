"use client"

import { useRef, useState } from "react"
import { HiOutlineBars3, HiOutlineUser, HiOutlineXMark } from "react-icons/hi2"
import { useHomepageActiveSection } from "./homepage-scroll"
import { Brand } from "@/components/shared/portfolio-ui"
import { portfolioNavigation } from "@/data/navigation"
import { banglaNavigation } from "@/data/blog/copy"
import type { Language } from "@/data/blog/schema"

export function Navbar({
  blogLanguage,
  showExperience = false,
  showScientificArticles = false,
}: {
  blogLanguage?: Language
  showExperience?: boolean
  showScientificArticles?: boolean
}) {
  const navigation = portfolioNavigation(showExperience, showScientificArticles)
  const active = useHomepageActiveSection()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const bangla = blogLanguage === "bn"

  return (
    <header className="portfolio-header">
      <nav
        className="portfolio-nav portfolio-container"
        aria-label={bangla ? "প্রধান নেভিগেশন" : "Main navigation"}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            setOpen(false)
            toggle.current?.focus()
          }
        }}
      >
        <Brand
          href={blogLanguage ? "/#home" : undefined}
          fullName={Boolean(blogLanguage)}
          label={bangla ? "Brinto.dev হোম" : undefined}
          onClick={() => setOpen(false)}
        />
        <button
          ref={toggle}
          type="button"
          className="menu-toggle"
          aria-label={
            bangla
              ? open
                ? "মেনু বন্ধ করুন"
                : "মেনু খুলুন"
              : open
                ? "Close menu"
                : "Open menu"
          }
          aria-controls="portfolio-navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? (
            <HiOutlineXMark aria-hidden="true" />
          ) : (
            <HiOutlineBars3 aria-hidden="true" />
          )}
        </button>
        <div
          id="portfolio-navigation"
          className="navigation-panel"
          data-open={open}
        >
          <ul className="navigation-links">
            {navigation.map(({ label, href }) => (
              <li key={href}>
                <a
                  href={
                    blogLanguage && href.startsWith("#") ? `/${href}` : href
                  }
                  aria-current={
                    blogLanguage
                      ? href === "/blogs"
                        ? "page"
                        : undefined
                      : active === href
                        ? "location"
                        : undefined
                  }
                  onClick={() => setOpen(false)}
                >
                  {bangla ? banglaNavigation[label] : label}
                </a>
              </li>
            ))}
          </ul>
          <a
            href="/login"
            className="portfolio-button portfolio-button--outline login-link"
            onClick={() => setOpen(false)}
          >
            <HiOutlineUser aria-hidden="true" /> {bangla ? "লগইন" : "Login"}
          </a>
        </div>
      </nav>
    </header>
  )
}
