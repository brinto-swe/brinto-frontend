"use client"

import Image from "next/image"
import { useState } from "react"
import { HiOutlineDocumentText } from "react-icons/hi2"
import { SectionHeading } from "@/components/shared/portfolio-ui"
import { Button } from "@/components/ui/button"
import { useProjectQuery } from "@/hooks/use-project-query"
import {
  publicArticleListPath,
  readPublicArticleList,
  scientificDate,
  type ScientificArticlePage,
} from "@/data/scientific-articles-api"
import { ScientificArticleDialog } from "./scientific-article-dialog"

export function ScientificArticlesSection({
  initialPage,
}: {
  initialPage: ScientificArticlePage
}) {
  const [area, setArea] = useState("")
  const [page, setPage] = useState(1)
  const initial = !area && page === 1
  const query = useProjectQuery(
    initial ? null : publicArticleListPath(page, area),
    readPublicArticleList
  )
  const records = initial ? initialPage : query.data
  const last = records
    ? Math.max(1, Math.ceil(records.total / records.limit))
    : page
  return (
    <section
      id="scientific-articles"
      className="portfolio-section"
      aria-labelledby="scientific-articles-title"
    >
      <div className="portfolio-container">
        <SectionHeading
          id="scientific-articles-title"
          label="Research"
          title="Scientific"
          accent="Articles"
          icon={HiOutlineDocumentText}
        />
        {initialPage.researchAreas.length > 0 && (
          <label className="mb-5 flex flex-wrap items-center gap-2 font-medium">
            Research area
            <select
              className="max-w-full rounded-md border bg-white px-3 py-2"
              value={area}
              onChange={(event) => {
                setArea(event.target.value)
                setPage(1)
              }}
            >
              <option value="">All research areas</option>
              {initialPage.researchAreas.map(({ key, label }) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
        {query.loading && <p role="status">Loading scientific articles…</p>}
        {query.error && (
          <p role="alert">
            Scientific articles are temporarily unavailable.{" "}
            <Button variant="outline" onClick={query.retry}>
              Retry
            </Button>
          </p>
        )}
        {records && !records.items.length && (
          <p role="status">No published articles match this research area.</p>
        )}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {records?.items.map((article) => (
            <article
              key={article.slug}
              className="portfolio-card flex min-w-0 flex-col gap-3 p-5 [overflow-wrap:anywhere]"
            >
              {article.cover && (
                <div className="flex h-44 items-center justify-center rounded-lg bg-sky-50">
                  <Image
                    src={article.cover.imageUrl}
                    alt={article.cover.altText}
                    width={article.cover.width}
                    height={article.cover.height}
                    unoptimized
                    className="h-auto max-h-full w-auto max-w-full object-contain"
                  />
                </div>
              )}
              <p className="text-sm font-semibold text-blue-800">
                {article.researchArea.label}
                {article.featured && " · Featured"}
              </p>
              <h3 className="text-lg font-semibold">{article.title}</h3>
              <p className="text-sm">
                {article.publicationName} ·{" "}
                <time dateTime={article.publicationDate}>
                  {scientificDate(article.publicationDate)}
                </time>
              </p>
              <p className="text-sm">{article.authors.join(", ")}</p>
              <p>{article.abstract}</p>
              {article.keywords.length > 0 && (
                <ul className="flex flex-wrap gap-2" aria-label="Keywords">
                  {article.keywords.map((keyword) => (
                    <li
                      key={keyword}
                      className="rounded-full bg-sky-50 px-2 py-1 text-xs"
                    >
                      {keyword}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-auto pt-2">
                <ScientificArticleDialog article={article} />
              </div>
            </article>
          ))}
        </div>
        {(page > 1 || last > 1) && (
          <nav
            className="mt-5 flex flex-wrap items-center justify-center gap-3"
            aria-label="Scientific article pages"
          >
            <Button
              variant="outline"
              disabled={query.loading || page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span>
              Page {page}
              {records && ` of ${last}`}
            </span>
            <Button
              variant="outline"
              disabled={query.loading || page >= last}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </nav>
        )}
      </div>
    </section>
  )
}
