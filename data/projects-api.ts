import type { UploadedImage } from "@/components/admin/image-uploader"

export const projectTypes = {
  web: "Web Development",
  ai: "AI / ML",
  "full-stack": "Full-Stack",
  academic: "Academic",
}
export type ProjectType = keyof typeof projectTypes
export const projectStatuses = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
}
export type ProjectStatus = keyof typeof projectStatuses
export type ProjectLink = { label: string; url: string }
export type ProjectImage = {
  src: string
  width: number
  height: number
  alt: string
  crop?: { x: number; y: number; width: number; height: number }
  asset?: Pick<UploadedImage, "assetId" | "mimeType" | "fileSize">
}
export type Project = {
  title: string
  slug: string
  shortDescription: string
  description: string
  categories: ProjectType[]
  technologies: string[]
  image: ProjectImage | null
  links: ProjectLink[]
  displayOrder: number
  featured: boolean
}
export type AdminProject = Project & {
  id: string
  status: ProjectStatus
  createdAt: string
  updatedAt: string
}
export type ProjectPage = {
  items: Project[]
  page: number
  limit: number
  total: number
  featuredTotal: number
}
export type AdminProjectPage = Omit<ProjectPage, "items" | "featuredTotal"> & {
  items: AdminProject[]
  countsByStatus: Record<ProjectStatus, number>
}

export function projectSlug(title: string) {
  return title
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100)
    .replace(/-$/, "")
}

export function safeProjectLink(value: string) {
  if (
    /[\s\\\u0000-\u001f\u007f]/u.test(value) ||
    !/^https?:\/\/[^/]/i.test(value)
  )
    return false
  try {
    const url = new URL(value)
    return Boolean(url.hostname && !url.username && !url.password)
  } catch {
    return false
  }
}

export class ProjectApiError extends Error {
  readonly fields: Record<string, string>
  readonly status: number
  constructor(
    status: number,
    message: string,
    fields: Record<string, string> = {}
  ) {
    super(message)
    this.fields = fields
    this.status = status
  }
}

async function request<T>(path: string, options: RequestInit = {}) {
  const deadline = AbortSignal.timeout(10_000)
  const response = await fetch(path, {
    ...options,
    cache: "no-store",
    redirect: "error",
    credentials: "same-origin",
    signal: options.signal
      ? AbortSignal.any([deadline, options.signal])
      : deadline,
    headers: {
      Accept: "application/json",
      ...(options.body && { "Content-Type": "application/json" }),
    },
  })
  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    const message =
      response.status === 401
        ? "Sign in again to manage projects."
        : response.status === 403
          ? "Owner access is required."
          : data?.code === "PROJECT_INDEX_REQUIRED"
            ? "Project creation requires the unique slug index."
            : response.status >= 500 || typeof data?.error !== "string"
              ? "Projects are temporarily unavailable."
              : data.error
    const fields =
      data?.fields && typeof data.fields === "object"
        ? Object.fromEntries(
            Object.entries(data.fields).filter(
              (entry): entry is [string, string] => typeof entry[1] === "string"
            )
          )
        : {}
    throw new ProjectApiError(response.status, message, fields)
  }
  return data as T
}

function params(values: Record<string, string | number>) {
  return new URLSearchParams(
    Object.entries(values)
      .filter(([, value]) => value !== "")
      .map(([key, value]) => [key, String(value)])
  )
}

export const projectListPath = (
  query = "",
  category = "",
  status = "",
  page = 1,
  limit = 5
) =>
  `/api/admin/projects?${params({ q: query.trim(), category, status, page, limit })}`
export const projectPath = (id: string) =>
  `/api/admin/projects/${encodeURIComponent(id)}`
export const readProjectList = (path: string, signal?: AbortSignal) =>
  request<AdminProjectPage>(path, { signal })
export const readProject = (path: string, signal?: AbortSignal) =>
  request<{ item: AdminProject }>(path, { signal })
export const readPublicProjects = (
  category = "",
  page = 1,
  origin = "",
  signal?: AbortSignal
) =>
  request<ProjectPage>(`${origin}/api/projects?${params({ category, page })}`, {
    signal,
  })
export const saveProject = (project: Project, id?: string) => {
  const { slug, ...edits } = project
  return request<{ item: AdminProject }>(
    id ? projectPath(id) : "/api/admin/projects",
    {
      method: id ? "PATCH" : "POST",
      body: JSON.stringify(id ? edits : { ...edits, slug }),
    }
  )
}
export const changeProjectStatus = (id: string, status: ProjectStatus) =>
  request<{ item: AdminProject }>(`${projectPath(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  })
export const deleteProject = (id: string) =>
  request<void>(projectPath(id), { method: "DELETE" })
