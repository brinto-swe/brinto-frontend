import { useState } from "react"
import Image from "next/image"
import { HiArrowUpRight, HiOutlineLink, HiOutlineShare } from "react-icons/hi2"
import { DialogTrigger } from "@/components/ui/dialog"
import { ArticleLabels, ArticleMeta } from "./article-meta"
import {
  copyArticleLink,
  shareArticle,
  type ShareFeedback,
} from "./article-sharing"
import { feedCopy } from "@/data/blog/copy"
import type { PublicPostCard } from "@/data/blog/api"
import type { Language } from "@/data/blog/schema"

function articleUrl(id: string) {
  const url = new URL(window.location.href)
  url.search = ""
  url.hash = id
  return url.toString()
}

function ShareActions({
  post,
  language,
}: {
  post: PublicPostCard
  language: Language
}) {
  const [feedback, setFeedback] = useState<ShareFeedback | null>(null)
  const copy = feedCopy[language]

  async function share() {
    const url = articleUrl(post.slug)
    setFeedback(null)
    setFeedback(await shareArticle(navigator, post.title[language], url))
  }

  return (
    <>
      <div className="blog-share-actions">
        <button type="button" onClick={share}>
          <HiOutlineShare aria-hidden="true" />
          {copy.share}
        </button>
        <button
          type="button"
          onClick={async () =>
            setFeedback(await copyArticleLink(navigator, articleUrl(post.slug)))
          }
        >
          <HiOutlineLink aria-hidden="true" />
          {copy.copy}
        </button>
      </div>
      <div className="blog-share-feedback" role="status">
        {feedback?.kind === "copied" && copy.copied}
        {feedback?.kind === "manual" && (
          <>
            {copy.manualCopy}
            <input
              type="url"
              readOnly
              value={feedback.url}
              aria-label={copy.link}
              onFocus={(event) => event.currentTarget.select()}
            />
          </>
        )}
      </div>
    </>
  )
}

export function ArticleCard({
  post,
  language,
}: {
  post: PublicPostCard
  language: Language
}) {
  const copy = feedCopy[language]
  const headingId = `${post.slug}-title`
  const image = post.featuredImage

  return (
    <article aria-labelledby={headingId} className="blog-card portfolio-card">
      <header className="blog-card-top">
        {image?.kind === "sprite" && (
          <div
            className="blog-thumbnail"
            aria-hidden="true"
            style={{
              backgroundPosition: `${(image.tile % 3) * 50}% ${image.tile < 3 ? "12.5%" : "87.5%"}`,
            }}
          />
        )}
        {image?.kind === "image" && (
          <Image
            className="blog-thumbnail blog-cover-image"
            src={image.src}
            alt={image.alt[language]}
            width={image.width}
            height={image.height}
            unoptimized={/^https:\/\//i.test(image.src)}
            sizes="(max-width: 560px) 40vw, 180px"
          />
        )}
        <div className="blog-card-meta">
          <ArticleLabels post={post} language={language} />
          <ArticleMeta post={post} language={language} />
        </div>
      </header>
      <h2 id={headingId}>{post.title[language]}</h2>
      <p className="blog-excerpt">{post.excerpt[language]}</p>
      <ul className="blog-tags" aria-label={copy.tags}>
        {post.tags[language].map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <div className="blog-card-tools">
        <DialogTrigger
          id={`read-${post.slug}`}
          data-article-id={post.slug}
          className="blog-read"
        >
          {copy.readMore}
          <HiArrowUpRight aria-hidden="true" />
        </DialogTrigger>
        <ShareActions post={post} language={language} />
      </div>
    </article>
  )
}
