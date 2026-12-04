"use client"

import type { PublicProfile } from "@/data/profile-contact-api"

import Image from "next/image"
import { useRef, useState, useSyncExternalStore } from "react"
import {
  HiOutlineBookOpen,
  HiOutlineMagnifyingGlass,
  HiOutlineXMark,
} from "react-icons/hi2"
import { Navbar } from "@/components/layout/navbar"
import { Footer } from "@/components/layout/footer"
import { Wave } from "@/components/shared/portfolio-ui"
import { PortfolioMotion } from "@/components/shared/portfolio-motion"
import { ArticleCard } from "./article-card"
import { ArticleDialog } from "./article-dialog"
import { BlogLanguage } from "./blog-language"
import { Dialog } from "@/components/ui/dialog"
import { feedCopy } from "@/data/blog/copy"
import { isArticleSlug, type BlogPage } from "@/data/blog/api"
import { categories, type Category, type Language } from "@/data/blog/schema"
import { useBlogFeed } from "./use-blog-feed"

const categoryKeys = Object.keys(categories) as Category[]
const languageKey = "brinto-blog-language"
const languageChange = "brinto-blog-language-change"
const numberFormat = {
  en: new Intl.NumberFormat("en-US"),
  bn: new Intl.NumberFormat("bn-BD"),
}
let sessionLanguage: Language = "en"

function subscribeLanguage(notify: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key !== null && event.key !== languageKey) return
    sessionLanguage = event.newValue === "bn" ? "bn" : "en"
    notify()
  }

  window.addEventListener("storage", onStorage)
  window.addEventListener(languageChange, notify)
  return () => {
    window.removeEventListener("storage", onStorage)
    window.removeEventListener(languageChange, notify)
  }
}

function getLanguage(): Language {
  try {
    const preference = window.localStorage.getItem(languageKey)
    return preference === "bn" || preference === "en"
      ? preference
      : sessionLanguage
  } catch {
    return sessionLanguage
  }
}

function setLanguage(language: Language) {
  sessionLanguage = language
  try {
    window.localStorage.setItem(languageKey, language)
  } catch {
    // A storage-restricted browser can still switch languages for this visit.
  }
  window.dispatchEvent(new Event(languageChange))
}

function subscribeHash(notify: () => void) {
  window.addEventListener("hashchange", notify)
  window.addEventListener("popstate", notify)
  return () => {
    window.removeEventListener("hashchange", notify)
    window.removeEventListener("popstate", notify)
  }
}

function openArticle(slug: string) {
  const url = new URL(window.location.href)
  url.hash = slug
  window.history.pushState(
    { ...window.history.state, brintoArticle: slug },
    "",
    url
  )
  window.dispatchEvent(new Event("hashchange"))
}

function closeArticle(slug: string) {
  if (window.history.state?.brintoArticle === slug) {
    window.history.back()
    return
  }
  const url = new URL(window.location.href)
  url.hash = ""
  window.history.replaceState(window.history.state, "", url)
  window.dispatchEvent(new Event("hashchange"))
}

export function BlogFeed({
  fontClass,
  initialPage,
  savedProfile,
}: {
  fontClass: string
  initialPage: BlogPage | null
  savedProfile?: PublicProfile | null
}) {
  const language = useSyncExternalStore<Language>(
    subscribeLanguage,
    getLanguage,
    () => "en"
  )
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash.slice(1),
    () => ""
  )
  const {
    filters: { query, category },
    result,
    change,
    loadMore,
  } = useBlogFeed(initialPage)
  const [closingSlug, setClosingSlug] = useState<string | null>(null)
  const searchField = useRef<HTMLInputElement>(null)
  const copy = feedCopy[language]
  const number = numberFormat[language]
  const page = result.status === "ready" ? result.page : null
  const articleSlug =
    hash !== "blog-results" && isArticleSlug(hash) ? hash : null
  const readerSlug = articleSlug ?? closingSlug

  function clearSearch() {
    change("", category)
    searchField.current?.focus()
  }

  return (
    <Dialog
      open={Boolean(articleSlug)}
      triggerId={readerSlug ? `read-${readerSlug}` : null}
      onOpenChange={(open, { trigger }) => {
        if (open) {
          const slug = trigger?.getAttribute("data-article-id")
          if (slug && slug !== articleSlug) openArticle(slug)
        } else if (articleSlug) {
          setClosingSlug(articleSlug)
          closeArticle(articleSlug)
        }
      }}
      onOpenChangeComplete={(open) => {
        if (!open) setClosingSlug(null)
      }}
    >
      <div className={`portfolio blog-page ${fontClass}`} lang={language}>
        <a className="skip-link" href="#blog-results">
          {copy.skip}
        </a>
        <Navbar blogLanguage={language} />
        <main>
          <section className="blog-hero" aria-labelledby="blog-title">
            <div className="blog-container blog-hero-grid">
              <div className="blog-hero-topline">
                <span className="section-label">
                  <HiOutlineBookOpen aria-hidden="true" />
                  {copy.badge}
                </span>
                {!articleSlug && (
                  <BlogLanguage language={language} onChange={setLanguage} />
                )}
              </div>
              <div className="blog-hero-copy">
                <h1 id="blog-title">
                  {copy.title} <span>{copy.accent}</span>
                </h1>
                <p>{copy.intro}</p>
              </div>
              <Image
                className="blog-hero-art"
                src="/blog/desk.webp"
                alt=""
                width={960}
                height={492}
                preload
                sizes="(max-width: 560px) 80vw, (max-width: 900px) 36vw, 400px"
              />
            </div>
            <Wave className="blog-hero-wave" />
          </section>
          <section
            className="blog-container blog-content"
            id="blog-results"
            aria-label={copy.allResults}
            tabIndex={-1}
          >
            <div className="blog-toolbar">
              <div className="blog-search" role="search">
                <HiOutlineMagnifyingGlass aria-hidden="true" />
                <input
                  ref={searchField}
                  type="search"
                  value={query}
                  maxLength={200}
                  onChange={(event) =>
                    change(event.currentTarget.value, category, 250)
                  }
                  aria-label={copy.search}
                  placeholder={copy.search}
                />
                {query && (
                  <button
                    type="button"
                    aria-label={copy.clear}
                    onClick={clearSearch}
                  >
                    <HiOutlineXMark aria-hidden="true" />
                  </button>
                )}
              </div>
              <div
                className="blog-filters"
                role="group"
                aria-label={copy.filters}
              >
                {(["all", ...categoryKeys] as const).map((key) => {
                  const label =
                    key === "all" ? copy.all : categories[key][language]
                  const count = page?.facets[key]
                  return (
                    <button
                      type="button"
                      key={key}
                      aria-pressed={key === category}
                      onClick={() => {
                        if (key !== category) change(query, key)
                      }}
                    >
                      {label}{" "}
                      {count !== undefined && (
                        <span aria-hidden="true">{number.format(count)}</span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="blog-result-line">
              <p role="status">
                {page &&
                  copy.results(
                    number.format(page.items.length),
                    number.format(page.total)
                  )}
              </p>
              <span>{copy.demo}</span>
            </div>
            {result.status === "loading" ? (
              <div className="portfolio-card blog-empty" role="status">
                {copy.loading}
              </div>
            ) : result.status === "error" ||
              result.status === "invalid-query" ? (
              <div className="portfolio-card blog-empty">
                <h2 role="alert">
                  {result.status === "error"
                    ? copy.unavailable
                    : copy.queryLimit}
                </h2>
                <button
                  className="portfolio-button portfolio-button--outline"
                  type="button"
                  onClick={() =>
                    result.status === "error"
                      ? change(query, category)
                      : clearSearch()
                  }
                >
                  {result.status === "error" ? copy.retry : copy.clear}
                </button>
              </div>
            ) : result.status === "ready" && result.page.items.length > 0 ? (
              <>
                <div className="blog-grid">
                  {result.page.items.map((post) => (
                    <ArticleCard
                      key={post.slug}
                      post={post}
                      language={language}
                    />
                  ))}
                </div>
                <div className="blog-pagination">
                  {result.more === "error" && (
                    <p role="alert">{copy.loadMoreError}</p>
                  )}
                  {result.page.nextCursor && (
                    <button
                      className="portfolio-button portfolio-button--outline"
                      type="button"
                      onClick={loadMore}
                      disabled={result.more === "loading"}
                    >
                      {result.more === "loading"
                        ? copy.loading
                        : result.more === "error"
                          ? copy.retry
                          : copy.more}
                    </button>
                  )}
                  <p role="status">{!result.page.nextCursor && copy.end}</p>
                </div>
              </>
            ) : (
              <div className="portfolio-card blog-empty">
                <HiOutlineMagnifyingGlass aria-hidden="true" />
                <h2>{copy.empty}</h2>
                <p>{copy.emptyHint}</p>
                <button
                  className="portfolio-button portfolio-button--outline"
                  type="button"
                  onClick={() => {
                    change("", "all")
                    searchField.current?.focus()
                  }}
                >
                  {copy.reset}
                </button>
              </div>
            )}
          </section>
        </main>
        <Footer blogLanguage={language} savedProfile={savedProfile} />
        <PortfolioMotion />
      </div>
      {readerSlug && (
        <ArticleDialog
          key={readerSlug}
          slug={readerSlug}
          language={language}
          fontClass={fontClass}
          open={Boolean(articleSlug)}
          onLanguageChange={setLanguage}
          finalFocus={() =>
            document.getElementById(`read-${readerSlug}`) ?? searchField.current
          }
        />
      )}
    </Dialog>
  )
}
