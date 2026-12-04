export const certificateCategories = {
  cloud: "Cloud",
  data: "Data",
  "web-development": "Web development",
  "ai-ml": "AI / ML",
  programming: "Programming",
  cybersecurity: "Cybersecurity",
  tools: "Tools",
  other: "Other",
}
export const certificateStatuses = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
}

export type CertificateCategory = keyof typeof certificateCategories
export type CertificateStatus = keyof typeof certificateStatuses

type CertificateFields = {
  title: string
  issuer: string
  category: CertificateCategory | null
  description: string
  issueDate: string | null
  expirationDate: string | null
  credentialId: string
  showCredentialId: boolean
  verificationUrl: string
  featured: boolean
  displayOrder?: number
}

export type CertificateImage = {
  assetId: string
  imageUrl: string
  width: number
  height: number
  mimeType: "image/png" | "image/jpeg" | "image/webp"
  fileSize: number
  altText: string
}

export type CertificateInput = CertificateFields & {
  image?: { assetId: string; altText: string } | null
}

export type AdminCertificate = CertificateFields & {
  id: string
  displayOrder: number
  image: CertificateImage | null
  status: CertificateStatus
  createdAt: string
  updatedAt: string
}

export type CertificatePage = {
  items: AdminCertificate[]
  page: number
  limit: number
  total: number
  countsByStatus: Record<CertificateStatus, number>
}

type CertificateVersion = { item: AdminCertificate; etag: string }

export class CertificationApiError extends Error {
  readonly status: number
  readonly fields: Record<string, string>
  readonly code?: string

  constructor(
    status: number,
    message: string,
    fields: Record<string, string> = {},
    code?: string
  ) {
    super(message)
    this.status = status
    this.fields = fields
    this.code = code
  }

  get stale() {
    return (
      this.status === 412 ||
      (this.status === 409 && this.code === "CERTIFICATION_CHANGED")
    )
  }
}

async function request(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers)
  headers.set("Accept", "application/json")
  if (options.body) headers.set("Content-Type", "application/json")
  const timeout = AbortSignal.timeout(10_000)
  const response = await fetch(path, {
    ...options,
    headers,
    signal: options.signal
      ? AbortSignal.any([options.signal, timeout])
      : timeout,
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
  })
  const data =
    response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok || (response.status !== 204 && !data)) {
    const status = response.status
    const code = typeof data?.code === "string" ? data.code : undefined
    const message =
      status === 401
        ? "Sign in again to manage certificates."
        : status === 403
          ? "Owner access is required."
          : status === 412 ||
              (status === 409 && code === "CERTIFICATION_CHANGED")
            ? "This certificate changed since you opened it. Reload the saved version before editing or deleting it."
            : status >= 500 || typeof data?.error !== "string"
              ? "Certifications are temporarily unavailable."
              : data.error
    const fields =
      data?.fields && typeof data.fields === "object"
        ? Object.fromEntries(
            Object.entries(data.fields).filter(
              (entry): entry is [string, string] => typeof entry[1] === "string"
            )
          )
        : {}
    throw new CertificationApiError(status, message, fields, code)
  }
  return { data, etag: response.headers.get("ETag") }
}

const root = "/api/admin/certifications"

export function certificationListPath(
  query = "",
  category = "",
  status = "",
  page = 1,
  limit = 5
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })
  if (query.trim()) params.set("q", query.trim())
  if (category) params.set("category", category)
  if (status) params.set("status", status)
  return `${root}?${params}`
}

export const certificationPath = (id: string) =>
  `${root}/${encodeURIComponent(id)}`

export async function readCertificationList(
  path: string,
  signal?: AbortSignal
): Promise<CertificatePage> {
  const { data } = await request(path, { signal })
  if (!Array.isArray(data?.items) || !data.countsByStatus)
    throw new Error("Invalid Certifications listing response.")
  return data
}

export async function readCertification(
  path: string,
  signal?: AbortSignal
): Promise<CertificateVersion> {
  const { data, etag } = await request(path, { signal })
  if (!data?.item || !etag)
    throw new Error("The current certificate version could not be read.")
  return { item: data.item, etag }
}

export async function createCertification(
  input: CertificateInput,
  key: string
) {
  await request(root, {
    method: "POST",
    headers: { "Idempotency-Key": key },
    body: JSON.stringify(input),
  })
}

export async function updateCertification(
  id: string,
  edits: Partial<CertificateInput>,
  etag: string
) {
  await request(certificationPath(id), {
    method: "PATCH",
    headers: { "If-Match": etag },
    body: JSON.stringify(edits),
  })
}

export async function changeCertificationStatus(
  id: string,
  status: CertificateStatus,
  etag: string
) {
  await request(`${certificationPath(id)}/status`, {
    method: "PATCH",
    headers: { "If-Match": etag },
    body: JSON.stringify({ status }),
  })
}

export async function deleteCertification(id: string, etag: string) {
  await request(certificationPath(id), {
    method: "DELETE",
    headers: { "If-Match": etag },
  })
}

export function certificationChanges(
  previous: CertificateInput,
  next: CertificateInput
): Partial<CertificateInput> {
  return Object.fromEntries(
    Object.entries(next).filter(
      ([key, value]) =>
        JSON.stringify(value) !==
        JSON.stringify(previous[key as keyof CertificateInput])
    )
  )
}

export type PublicCertificate = Pick<
  CertificateFields,
  "title" | "issuer" | "category" | "issueDate" | "expirationDate" | "featured"
> & {
  id: string
  image: Pick<
    CertificateImage,
    "imageUrl" | "width" | "height" | "mimeType" | "altText"
  > | null
}

export type PublicCertificateDetail = PublicCertificate & {
  description: string
  credentialId?: string
  verificationUrl?: string
}

export type PublicCertificatePage = {
  items: PublicCertificate[]
  page: number
  limit: number
  total: number
}

export const certificateGalleryLimit = 6

export function publicCertificationListPath(
  category: CertificateCategory | "" = "",
  page = 1,
  limit = certificateGalleryLimit
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })
  if (category) params.set("category", category)
  return `/api/certifications?${params}`
}

export async function readPublicCertificationList(
  path: string,
  signal?: AbortSignal
): Promise<PublicCertificatePage> {
  const { data } = await request(path, { signal })
  if (
    !Array.isArray(data?.items) ||
    !Number.isSafeInteger(data.page) ||
    data.page < 1 ||
    !Number.isSafeInteger(data.limit) ||
    data.limit < 1 ||
    !Number.isSafeInteger(data.total) ||
    data.total < 0
  ) {
    throw new Error("Invalid public Certifications listing.")
  }
  return data
}

export function publicCertificationPath(id: string) {
  return `/api/certifications/${encodeURIComponent(id)}`
}

export async function readPublicCertification(
  path: string,
  signal?: AbortSignal
): Promise<PublicCertificateDetail> {
  const { data } = await request(path, { signal })
  if (!data?.item || typeof data.item.id !== "string")
    throw new Error("Invalid public certificate response.")
  return data.item
}

export async function discoverPublishedCertificateCategories(
  page: PublicCertificatePage,
  signal?: AbortSignal
) {
  const categories = Object.keys(certificateCategories) as CertificateCategory[]
  const present = new Set(page.items.map(({ category }) => category))
  if (page.total > page.items.length) {
    await Promise.allSettled(
      categories
        .filter((category) => !present.has(category))
        .map(async (category) => {
          const result = await readPublicCertificationList(
            publicCertificationListPath(category, 1, 1),
            signal
          )
          if (result.items.some((item) => item.category === category))
            present.add(category)
        })
    )
  }
  return categories.filter((category) => present.has(category))
}
