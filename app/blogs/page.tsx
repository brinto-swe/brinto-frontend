import { readPublicProfile } from "@/data/profile-contact-api"
import type { Metadata } from "next"
import { BlogFeed } from "@/components/blog/blog-feed"
import { blogBengali } from "@/lib/blog-font"
import { backendOrigin } from "@/lib/backend-origin"
import { fetchBlogPage } from "@/data/blog/api"
import "../portfolio.css"
import "./blogs.css"
import "./article-prose.css"

export const metadata: Metadata = {
  title: "Insights & Articles | Brinto.dev",
  description:
    "Read Brinto.dev’s bilingual demo articles on AI, web development, and software engineering in English and Bangla.",
}

export const dynamic = "force-dynamic"

export default async function BlogsPage() {
  const profile = readPublicProfile(backendOrigin())
  let initialPage = null
  try {
    initialPage = await fetchBlogPage({}, undefined, backendOrigin())
  } catch {
    // The page can still render its retry state while the API is unavailable.
  }
  return (
    <BlogFeed
      fontClass={blogBengali.variable}
      initialPage={initialPage}
      savedProfile={await profile}
    />
  )
}
