import type { UploadedImage } from "@/components/admin/image-uploader"

type Education = {
  id: string
  institution: string
  degree: string
  current?: boolean
  duration?: string
  description?: string
}

export type PublicEducation = Education & {
  logo: Pick<UploadedImage, "imageUrl" | "height" | "width"> | null
}

export type OwnerEducation = Education & { logo: UploadedImage | null }

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store" })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.error || "Education is temporarily unavailable.")
  }
  return response.json()
}

export async function readPublicEducation(
  origin: string,
  signal?: AbortSignal
) {
  const { items } = await request<{ items: PublicEducation[] }>(
    new URL("/api/education", origin).href,
    { signal }
  )
  if (!Array.isArray(items)) throw new Error("Invalid education response.")
  return items
}

const ownerEndpoint = "/api/admin/education"

export async function readOwnerEducation(signal?: AbortSignal) {
  const { items } = await request<{ items: OwnerEducation[] }>(ownerEndpoint, {
    signal,
  })
  if (!Array.isArray(items)) throw new Error("Invalid education response.")
  return items
}

export async function saveEducationLogo(id: string, assetId: string | null) {
  const { item } = await request<{ item: OwnerEducation }>(
    `${ownerEndpoint}/${encodeURIComponent(id)}/logo`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assetId }),
    }
  )
  return item
}
