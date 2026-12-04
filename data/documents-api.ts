export type DocumentKind = "resume" | "cv"
export type DocumentInfo = {
  name: string
  size: number
  mimeType: "application/pdf"
  updatedAt: string
}
export type PublicDocuments = Record<DocumentKind, DocumentInfo | null>
export type OwnerDocuments = Record<
  DocumentKind,
  (DocumentInfo & { enabled: boolean }) | null
>
export const publicDocumentsPath = "/api/documents"
export const ownerDocumentsPath = "/api/admin/documents"

export function documentPath(
  kind: DocumentKind,
  action: "view" | "download",
  owner = false
) {
  return `${owner ? ownerDocumentsPath : publicDocumentsPath}/${kind}/${action}`
}

async function request(path: string, options: RequestInit = {}) {
  const timeout = AbortSignal.timeout(10_000)
  const response = await fetch(path, {
    ...options,
    cache: "no-store",
    credentials: "same-origin",
    redirect: "error",
    signal: options.signal
      ? AbortSignal.any([options.signal, timeout])
      : timeout,
  })
  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    throw new Error(payload?.error ?? "Documents are temporarily unavailable.")
  }
  return response.status === 204 ? null : response.json()
}

export async function readPublicDocuments(
  path: string,
  signal?: AbortSignal
): Promise<PublicDocuments> {
  const { documents } = await request(path, { signal })
  if (!documents || typeof documents !== "object")
    throw new Error("Documents are temporarily unavailable.")
  return documents
}

export async function readOwnerDocuments(
  path: string,
  signal?: AbortSignal
): Promise<OwnerDocuments> {
  const { documents } = await request(path, { signal })
  if (!documents || typeof documents !== "object")
    throw new Error("Documents are temporarily unavailable.")
  return documents
}

export async function uploadDocument(kind: DocumentKind, file: File) {
  await request(`${ownerDocumentsPath}/${kind}`, {
    method: "PUT",
    body: file,
    headers: {
      "Content-Type": "application/pdf",
      "X-Document-Filename": encodeURIComponent(file.name),
    },
  })
}

export async function setDocumentEnabled(kind: DocumentKind, enabled: boolean) {
  await request(`${ownerDocumentsPath}/${kind}`, {
    method: "PATCH",
    body: JSON.stringify({ enabled }),
    headers: { "Content-Type": "application/json" },
  })
}

export async function removeDocument(kind: DocumentKind) {
  await request(`${ownerDocumentsPath}/${kind}`, { method: "DELETE" })
}
