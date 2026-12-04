"use client"

import Image from "next/image"
import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useProjectQuery } from "@/hooks/use-project-query"
import {
  publicArticlePath,
  readPublicArticle,
  scientificDate,
  type ScientificArticleSummary,
} from "@/data/scientific-articles-api"

export function ScientificArticleDialog({
  article,
}: {
  article: ScientificArticleSummary
}) {
  const [open, setOpen] = useState(false)
  const close = useRef<HTMLButtonElement>(null)
  const { data, loading, error, retry } = useProjectQuery(
    open ? publicArticlePath(article.slug) : null,
    readPublicArticle
  )
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant="outline" />}
        aria-label={`Read article: ${article.title}`}
      >
        Read article
      </DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto overscroll-contain bg-white p-5 text-[#0b1b3b] motion-reduce:animate-none sm:max-w-3xl sm:p-7"
        initialFocus={close}
        showCloseButton={false}
      >
        <DialogClose
          ref={close}
          render={
            <Button variant="outline" size="sm" className="justify-self-end" />
          }
        >
          Close
        </DialogClose>
        <header className="space-y-2 [overflow-wrap:anywhere]">
          <DialogTitle className="text-xl sm:text-2xl">
            {article.title}
          </DialogTitle>
          <DialogDescription>
            {article.publicationName} ·{" "}
            {scientificDate(article.publicationDate)}
          </DialogDescription>
        </header>
        {loading && <p role="status">Loading article details…</p>}
        {error && (
          <div role="alert">
            <p>{error.message}</p>
            <Button variant="outline" onClick={retry}>
              Retry
            </Button>
          </div>
        )}
        {data && (
          <>
            {data.cover && (
              <Image
                src={data.cover.imageUrl}
                width={data.cover.width}
                height={data.cover.height}
                alt={data.cover.altText}
                unoptimized
                className="mx-auto h-auto max-h-72 w-auto max-w-full rounded-lg object-contain"
              />
            )}
            <div className="space-y-3 [overflow-wrap:anywhere]">
              <p>
                <strong>Authors</strong> {data.authors.join(", ")}
              </p>
              <p>
                <strong>Research area</strong> {data.researchArea.label}
              </p>
              {data.doi && (
                <p>
                  <strong>DOI</strong> {data.doi}
                </p>
              )}
              {data.keywords.length > 0 && (
                <p>
                  <strong>Keywords</strong> {data.keywords.join(", ")}
                </p>
              )}
              <p className="whitespace-pre-wrap">{data.description}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                className="portfolio-button portfolio-button--primary"
                href={data.paperUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open paper
              </a>
              {data.pdfUrl && (
                <a
                  className="portfolio-button portfolio-button--outline"
                  href={data.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open PDF
                </a>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
