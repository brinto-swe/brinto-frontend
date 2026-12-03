import type { PublicPostCard } from "@/data/blog/api"
import type {
  ArticleBlock,
  BlogImageAsset,
  Category,
  Localized,
} from "@/data/blog/schema"

export const postStatuses = ["draft", "published", "archived"] as const
export type PostStatus = (typeof postStatuses)[number]
export const statusLabel: Record<PostStatus, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
}
export type FeaturedImage =
  | { kind: "sprite"; tile: number }
  | {
      kind: "image"
      src: string
      width: number
      height: number
      alt: Localized<string>
      asset?: BlogImageAsset
    }
export type AdminPostCard = Omit<
  PublicPostCard,
  "categories" | "featuredImage" | "publishedAt"
> & {
  id: string
  status: PostStatus
  categories: Category[]
  featuredImage: FeaturedImage | null
  publishedAt: string | null
}
export type AdminPost = AdminPostCard & { content: Localized<ArticleBlock[]> }
export type PostEdits = Pick<
  AdminPost,
  | "title"
  | "excerpt"
  | "author"
  | "tags"
  | "categories"
  | "featuredImage"
  | "content"
>
export type AdminPostPage = {
  items: AdminPostCard[]
  total: number
  page: number
  limit: number
  countsByStatus: Record<PostStatus, number>
}

export class AdminBlogError extends Error {
  readonly status: number
  readonly fields: Record<string, string>

  constructor(
    status: number,
    fields: Record<string, string> = {},
    code?: string
  ) {
    super(
      status === 401
        ? "Your session has expired. Sign in again."
        : status === 403
          ? "Owner access is required."
          : status === 404
            ? "This article is no longer available."
            : status === 409
              ? code === "SLUG_CONFLICT"
                ? "This slug is already in use."
                : "This article changed. Reload before trying again."
              : status === 413
                ? "The article is too large to save. Reduce the amount of content and try again."
                : status === 422
                  ? "Review the validation details below."
                  : status === 400
                    ? "Check the request and try again. Search accepts up to 16 different words."
                    : "The Blog API is temporarily unavailable. Try again."
    )
    this.status = status
    this.fields = fields
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const deadline = AbortSignal.timeout(10_000)
  let response
  try {
    response = await fetch(path, {
      ...options,
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      headers: {
        Accept: "application/json",
        ...(options.body && { "Content-Type": "application/json" }),
      },
      signal: options.signal
        ? AbortSignal.any([deadline, options.signal])
        : deadline,
    })
  } catch {
    throw new AdminBlogError(0)
  }
  if (response.status === 204) return undefined as T
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const fields =
      body?.fields && typeof body.fields === "object"
        ? Object.fromEntries(
            Object.entries(body.fields).filter(
              (entry): entry is [string, string] => typeof entry[1] === "string"
            )
          )
        : {}
    throw new AdminBlogError(response.status, fields, body?.code)
  }
  if (!body) throw new AdminBlogError(0)
  return body as T
}

export function adminPostsPath({
  query = "",
  category = "",
  status = "",
  page = 1,
  limit = 5,
}: {
  query?: string
  category?: string
  status?: string
  page?: number
  limit?: number
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })
  if (query.trim()) params.set("q", query.trim())
  if (category) params.set("category", category)
  if (status) params.set("status", status)
  return `/api/admin/posts?${params}`
}

export const adminPostPath = (id: string) =>
  `/api/admin/posts/${encodeURIComponent(id)}`
export const readAdminPosts = (path: string, signal?: AbortSignal) =>
  request<AdminPostPage>(path, { signal })
export const readAdminPost = (path: string, signal?: AbortSignal) =>
  request<{ item: AdminPost }>(path, { signal })

export async function saveAdminPost(
  id: string | undefined,
  slug: string,
  edits: PostEdits
) {
  const response = await request<{ item: AdminPost }>(
    id ? adminPostPath(id) : "/api/admin/posts",
    {
      method: id ? "PATCH" : "POST",
      body: JSON.stringify(id ? edits : { ...edits, slug }),
    }
  )
  return response.item
}

export async function setAdminPostStatus(
  id: string,
  status: PostStatus,
  publishedAt?: string
) {
  const response = await request<{ item: AdminPost }>(
    `${adminPostPath(id)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({
        status,
        ...(status === "published" && publishedAt && { publishedAt }),
      }),
    }
  )
  return response.item
}

export function deleteAdminPost(id: string) {
  return request<void>(adminPostPath(id), { method: "DELETE" })
}
