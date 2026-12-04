import type { UploadedImage } from "@/components/admin/image-uploader"

type Education = {
  id: string
  institution: string
  degree: string
  current?: boolean
  department?: string
  start?: string
  end?: string
  duration?: string
  description?: string
  research?: string
}

export type PublicEducation = Education & {
  logo: Pick<UploadedImage, "imageUrl" | "height" | "width"> | null
}

export type OwnerEducation = Education & {
  logo: UploadedImage | null
  status?: string
  visibility?: string
}

export type EducationInput = Required<
  Pick<
    Education,
    | "institution"
    | "degree"
    | "department"
    | "start"
    | "end"
    | "current"
    | "description"
    | "research"
  >
> & { assetId?: string | null }

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store" })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.error || "Education is temporarily unavailable.")
  }
  return response.status === 204 ? (undefined as T) : response.json()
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

export async function saveEducation(input: EducationInput, id?: string) {
  const { item } = await request<{ item: OwnerEducation }>(
    id ? `${ownerEndpoint}/${encodeURIComponent(id)}` : ownerEndpoint,
    {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  )
  return item
}

export async function deleteEducation(id: string) {
  await request<void>(`${ownerEndpoint}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
}
