export const experienceStatuses = ["draft", "published", "archived"] as const
export type ExperienceStatus = (typeof experienceStatuses)[number]
export type ExperienceFields = {
  company: string
  position: string
  employmentType: string
  location: string
  startDate: string
  endDate: string | null
  current: boolean
  description: string
  technologies: string[]
  displayOrder: number
}
export type PublicExperience = ExperienceFields & { id: string }
export type OwnerExperience = PublicExperience & {
  status: ExperienceStatus
  version: number
  createdAt: string
  updatedAt: string
}
export type ExperiencePage = {
  items: OwnerExperience[]
  total: number
  page: number
  limit: number
  countsByStatus: Record<ExperienceStatus, number>
  employmentTypes: string[]
}
export class ExperienceRequestError extends Error {
  readonly fields: Record<string, string>
  constructor(message: string, fields: Record<string, string> = {}) {
    super(message)
    this.fields = fields
  }
}

const publicPath = "/api/experience"
const ownerPath = "/api/admin/experience"
export const experienceDetailPath = (id: string) =>
  `${ownerPath}/${encodeURIComponent(id)}`

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const deadline = AbortSignal.timeout(8000)
  const signal = options.signal
    ? AbortSignal.any([options.signal, deadline])
    : deadline
  const response = await fetch(url, { ...options, cache: "no-store", signal })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new ExperienceRequestError(
      response.status === 409
        ? "This experience changed. Reopen it to load the latest version."
        : response.status < 500 && typeof data?.error === "string"
          ? data.error
          : "Experience is temporarily unavailable. Try again.",
      data?.fields
    )
  }
  return response.status === 204 ? (undefined as T) : response.json()
}

export async function readPublicExperience(
  origin: string
): Promise<PublicExperience[] | null> {
  try {
    const page = await request<{ items: PublicExperience[] }>(
      new URL(publicPath, origin).href,
      { signal: AbortSignal.timeout(2500) }
    )
    return Array.isArray(page.items) ? page.items : null
  } catch {
    return null
  }
}

export function experienceListPath(
  q: string,
  status: string,
  employmentType: string,
  page: number
) {
  return `${ownerPath}?${new URLSearchParams({ q, status, employmentType, page: String(page) })}`
}
export function readExperienceList(path: string, signal: AbortSignal) {
  return request<ExperiencePage>(path, { signal })
}
export async function readOwnerExperience(path: string, signal: AbortSignal) {
  return (await request<{ item: OwnerExperience }>(path, { signal })).item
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
export function saveExperience(
  fields: ExperienceFields,
  existing?: OwnerExperience
) {
  return request<{ item: OwnerExperience }>(
    existing ? experienceDetailPath(existing.id) : ownerPath,
    mutation(existing ? "PATCH" : "POST", fields, existing?.version)
  )
}
export function setExperienceStatus(
  record: OwnerExperience,
  status: ExperienceStatus
) {
  return request<{ item: OwnerExperience }>(
    `${experienceDetailPath(record.id)}/status`,
    mutation("PATCH", { status }, record.version)
  )
}
export function deleteExperience(record: OwnerExperience) {
  return request<void>(
    experienceDetailPath(record.id),
    mutation("DELETE", undefined, record.version)
  )
}

const months = new Intl.DateTimeFormat("en", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})
export function formatExperienceMonth(value: string) {
  return months.format(new Date(`${value}-01T00:00:00Z`))
}
