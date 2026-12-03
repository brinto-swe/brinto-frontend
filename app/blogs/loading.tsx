import { feedCopy } from "@/data/blog/copy"

export default function Loading() {
  return (
    <main className="portfolio blog-page">
      <p className="blog-container blog-empty" role="status">
        {feedCopy.en.loading}
      </p>
    </main>
  )
}
