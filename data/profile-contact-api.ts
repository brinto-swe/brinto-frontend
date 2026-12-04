import type { UploadedImage } from "@/components/admin/image-uploader"

export const socialLabels = {
  github: "GitHub",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  medium: "Medium",
  x: "X",
  website: "Website",
  discord: "Discord",
} as const
export const profileTextKeys = [
  "name",
  "nickname",
  "title",
  "location",
  "email",
  "phone",
  "bio",
  "research",
  "whatsappPhone",
  "qqNumber",
  ...(Object.keys(socialLabels) as (keyof typeof socialLabels)[]),
] as const
export type ProfileText = Record<(typeof profileTextKeys)[number], string>
export type PublicQr = Pick<UploadedImage, "imageUrl" | "width" | "height"> & {
  altText: string
}
export type PublicProfile = ProfileText & {
  image: Omit<UploadedImage, "assetId"> | null
  whatsappQr: PublicQr | null
  wechatQr: PublicQr | null
}
export type ProfileImageField = "image" | "whatsappQr" | "wechatQr"
export type OwnerProfile = ProfileText &
  Record<ProfileImageField, UploadedImage | null>
export type ProfilePatch = Partial<ProfileText> &
  Partial<Record<ProfileImageField, { assetId: string } | null>>
export type MessageItem = {
  id: string
  name: string
  email: string
  subject: string
  createdAt: string
  read: boolean
  archived: boolean
}
export type MessageDetail = MessageItem & { message: string }
export type MessagePage = {
  items: MessageItem[]
  page: number
  total: number
  limit: number
}
export type MessageSummary = {
  total: number
  unread: number
  recent: MessageItem[]
}

export class PortfolioRequestError extends Error {
  readonly status: number
  readonly fields?: Record<string, string>

  constructor(status: number, fields?: Record<string, string>) {
    super(
      status === 401
        ? "Sign in again to continue."
        : status === 403
          ? "This action is not permitted."
          : status === 404
            ? "This record is no longer available."
            : status === 429
              ? "Too many submissions. Please try again later."
              : status === 422
                ? "Check the submitted fields."
                : "The service is temporarily unavailable. Please try again."
    )
    this.status = status
    this.fields = fields
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    ...options,
  })
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new PortfolioRequestError(response.status, error?.fields)
  }
  return response.status === 204 ? (undefined as T) : response.json()
}

function json(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }
}

export const ownerProfilePath = "/api/admin/profile"
export const messageSummaryPath = "/api/admin/messages/summary"
export async function readPublicProfile(origin: string) {
  try {
    return (
      await request<{ profile: PublicProfile }>(
        new URL("/api/profile", origin).href,
        { signal: AbortSignal.timeout(2500) }
      )
    ).profile
  } catch {
    return null
  }
}
export async function readOwnerProfile(path: string, signal: AbortSignal) {
  return (await request<{ profile: OwnerProfile }>(path, { signal })).profile
}
export async function saveProfile(patch: ProfilePatch) {
  return (
    await request<{ profile: OwnerProfile }>(
      ownerProfilePath,
      json("PATCH", patch)
    )
  ).profile
}
export function sendContact(body: Record<string, string>) {
  return request<{ received: true }>("/api/contact", json("POST", body))
}
export function messageListPath(q: string, status = "", page = 1) {
  return (
    "/api/admin/messages?" +
    new URLSearchParams({ q, status, page: String(page) })
  )
}
export function readMessages(path: string, signal: AbortSignal) {
  return request<MessagePage>(path, { signal })
}
export function readMessageSummary(path: string, signal: AbortSignal) {
  return request<MessageSummary>(path, { signal })
}
const messagePath = (id: string) =>
  "/api/admin/messages/" + encodeURIComponent(id)
export async function readMessage(path: string, signal: AbortSignal) {
  return (await request<{ message: MessageDetail }>(path, { signal })).message
}
export { messagePath }
export async function updateMessage(
  id: string,
  patch: Partial<Pick<MessageItem, "archived" | "read">>
) {
  return (
    await request<{ message: MessageDetail }>(
      messagePath(id),
      json("PATCH", patch)
    )
  ).message
}
export function deleteMessage(id: string) {
  return request<void>(messagePath(id), { method: "DELETE" })
}
