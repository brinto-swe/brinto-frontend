import type { UploadedImage } from "@/components/admin/image-uploader"

export const articleStatuses = ["draft", "published", "archived"] as const
export type ArticleStatus = (typeof articleStatuses)[number]
export type ResearchArea = { label: string; key: string }
export type ArticleCover = Pick<
  UploadedImage,
  "imageUrl" | "width" | "height"
> & { altText: string }
export type ScientificArticleSummary = {
  title: string
  slug: string
  abstract: string
  publicationName: string
  authors: string[]
  publicationDate: string
  doi: string
  researchArea: ResearchArea
  keywords: string[]
  cover: ArticleCover | null
  featured: boolean
  displayOrder: number
}
export type ScientificArticle = ScientificArticleSummary & {
  description: string
  paperUrl: string
  pdfUrl: string
}
export type OwnerScientificArticle = Omit<ScientificArticle, "cover"> & {
  id: string
  status: ArticleStatus
  version: number
  cover: (UploadedImage & { altText: string }) | null
}
export type ArticleInput = Omit<
  ScientificArticle,
  "researchArea" | "cover" | "slug" | "featured"
> & {
  researchArea: string
  slug?: string
  cover?: { assetId: string; altText: string } | null
  featured?: boolean
}
type Page<T> = {
  items: T[]
  total: number
  limit: number
  page: number
  researchAreas: ResearchArea[]
}
export type ScientificArticlePage = Page<ScientificArticleSummary> & {
  uniqueResearchAreaCount: number
}
export type OwnerScientificArticlePage = Page<OwnerScientificArticle> & {
  countsByStatus: Record<ArticleStatus, number>
}
export class ScientificArticleError extends Error {
  readonly fields: Record<string, string>
  readonly status: number
  constructor(
    message: string,
    status: number,
    fields: Record<string, string> = {}
  ) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

const publicPath = "/api/scientific-articles"
const ownerPath = "/api/admin/scientific-articles"
export const ownerArticlePath = (id: string) =>
  `${ownerPath}/${encodeURIComponent(id)}`
export const publicArticlePath = (slug: string) =>
  `${publicPath}/${encodeURIComponent(slug)}`
export const publicArticleListPath = (page = 1, researchArea = "") =>
  `${publicPath}?${new URLSearchParams({ page: String(page), researchArea })}`
export const ownerArticleListPath = (
  q: string,
  status: string,
  researchArea: string,
  page: number
) =>
  `${ownerPath}?${new URLSearchParams({ q, status, researchArea, page: String(page) })}`

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const timeout = AbortSignal.timeout(8000)
  const signal = options.signal
    ? AbortSignal.any([timeout, options.signal])
    : timeout
  const response = await fetch(path, { ...options, cache: "no-store", signal })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    const message =
      (response.status < 500 ||
        data?.code === "SCIENTIFIC_ARTICLE_INDEX_REQUIRED") &&
      typeof data?.error === "string"
        ? data.error
        : "Scientific articles are temporarily unavailable."
    throw new ScientificArticleError(message, response.status, data?.fields)
  }
  return response.status === 204 ? (undefined as T) : response.json()
}
export function readPublicArticleList(path: string, signal: AbortSignal) {
  return request<ScientificArticlePage>(path, { signal })
}
export async function readInitialScientificArticles(origin: string) {
  try {
    const result = await readPublicArticleList(
      new URL(publicArticleListPath(), origin).href,
      AbortSignal.timeout(2500)
    )
    return Array.isArray(result.items) ? result : null
  } catch {
    return null
  }
}
export async function readPublicArticle(path: string, signal: AbortSignal) {
  return (await request<{ item: ScientificArticle }>(path, { signal })).item
}
export function readOwnerArticleList(path: string, signal: AbortSignal) {
  return request<OwnerScientificArticlePage>(path, { signal })
}
export async function readOwnerArticle(path: string, signal: AbortSignal) {
  return (await request<{ item: OwnerScientificArticle }>(path, { signal }))
    .item
}
function mutation(
  method: string,
  body?: unknown,
  version?: number
): RequestInit {
  return {
    method,
    ...(body !== undefined && { body: JSON.stringify(body) }),
    headers: {
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(version !== undefined && { "If-Match": `"${version}"` }),
    },
  }
}
export function saveScientificArticle(
  fields: ArticleInput,
  existing?: OwnerScientificArticle
) {
  return request<{ item: OwnerScientificArticle }>(
    existing ? ownerArticlePath(existing.id) : ownerPath,
    mutation(existing ? "PATCH" : "POST", fields, existing?.version)
  )
}
export function changeArticleStatus(
  article: OwnerScientificArticle,
  status: ArticleStatus
) {
  return request<{ item: OwnerScientificArticle }>(
    `${ownerArticlePath(article.id)}/status`,
    mutation("PATCH", { status }, article.version)
  )
}
export function deleteScientificArticle(article: OwnerScientificArticle) {
  return request<void>(
    ownerArticlePath(article.id),
    mutation("DELETE", undefined, article.version)
  )
}
export function scientificSlug(title: string) {
  return title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{Mark}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100)
    .replace(/-$/, "")
}
const dates = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})
export function scientificDate(value: string) {
  return dates.format(new Date(`${value}T00:00:00Z`))
}
