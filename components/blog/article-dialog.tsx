import { useEffect, useRef, useState } from "react"
import { HiOutlineXMark } from "react-icons/hi2"
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { feedCopy } from "@/data/blog/copy"
import { fetchBlogArticle, type PublicPost } from "@/data/blog/api"
import type { Language } from "@/data/blog/schema"
import { ArticleContent } from "./article-content"
import { ArticleLabels, ArticleMeta } from "./article-meta"
import { BlogLanguage } from "./blog-language"
import { ReactionControls } from "./reaction-controls"

export function ArticleDialog({
  slug,
  language,
  fontClass,
  open,
  onLanguageChange,
  finalFocus,
}: {
  slug: string
  language: Language
  fontClass: string
  open: boolean
  onLanguageChange: (language: Language) => void
  finalFocus: () => HTMLElement | null
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<
    | { attempt: number; post: PublicPost | null }
    | { attempt: number; failed: true }
  >()
  const copy = feedCopy[language]
  const current = result?.attempt === attempt ? result : undefined
  const post = current && "post" in current ? current.post : null
  const failed = current && "failed" in current
  const title =
    post?.title[language] ??
    (!current
      ? copy.articleLoading
      : failed
        ? copy.articleUnavailable
        : copy.articleMissing)

  useEffect(() => {
    if (!open) return
    const request = new AbortController()
    void fetchBlogArticle(slug, request.signal).then(
      (article) => {
        if (!request.signal.aborted) setResult({ attempt, post: article })
      },
      () => {
        if (!request.signal.aborted) setResult({ attempt, failed: true })
      }
    )
    return () => request.abort()
  }, [slug, open, attempt])

  return (
    <DialogContent
      className={`blog-reader ${fontClass}`}
      lang={language}
      aria-modal="true"
      showCloseButton={false}
      initialFocus={heading}
      finalFocus={finalFocus}
    >
      <DialogHeader className="blog-reader-header">
        <div className="blog-reader-topline">
          {post && <ArticleLabels post={post} language={language} />}
          <div className="blog-reader-controls">
            {open && (
              <BlogLanguage language={language} onChange={onLanguageChange} />
            )}
            <DialogClose
              className="blog-reader-close"
              aria-label={copy.close}
              title={copy.close}
            >
              <HiOutlineXMark aria-hidden="true" />
            </DialogClose>
          </div>
        </div>
        <DialogTitle
          render={<h1 />}
          ref={heading}
          tabIndex={-1}
          className="blog-reader-title"
        >
          {title}
        </DialogTitle>
        {post && <ArticleMeta post={post} language={language} />}
        <DialogDescription className="sr-only">
          {post?.excerpt[language] ?? title}
        </DialogDescription>
      </DialogHeader>
      <div
        className="blog-reader-body"
        tabIndex={0}
        role="region"
        aria-label={copy.articleBody}
        aria-busy={!current}
      >
        <div className="blog-prose">
          {post ? (
            <>
              <p className="blog-reader-lead">{post.excerpt[language]}</p>
              <ArticleContent blocks={post.content[language]} />
              {post.id && (
                <ReactionControls
                  key={post.id}
                  postId={post.id}
                  language={language}
                />
              )}
            </>
          ) : !current ? (
            <p role="status">{copy.articleLoading}</p>
          ) : failed ? (
            <div className="blog-pagination">
              <p className="sr-only" role="alert">
                {copy.articleUnavailable}
              </p>
              <button
                className="portfolio-button portfolio-button--outline"
                type="button"
                onClick={() => setAttempt((value) => value + 1)}
              >
                {copy.retry}
              </button>
            </div>
          ) : (
            <p role="status">{copy.articleMissingHint}</p>
          )}
        </div>
      </div>
    </DialogContent>
  )
}
