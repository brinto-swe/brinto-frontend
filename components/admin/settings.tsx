"use client"

import { useRef, useState } from "react"
import { Download, Eye, FileText, Trash2, Upload } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { toast } from "sonner"
import { useProjectQuery } from "@/hooks/use-project-query"
import {
  documentPath,
  ownerDocumentsPath,
  readOwnerDocuments,
  removeDocument,
  setDocumentEnabled,
  uploadDocument,
  type DocumentKind,
} from "@/data/documents-api"
import { formatDate } from "./data"
import { useAdmin } from "./store"
import { Button, Confirm, Empty, Heading, Modal } from "./ui"

const documentLabels = { resume: "Resume", cv: "CV" }
const maxDocumentSize = 1024 * 1024
export function Documents() {
  const { documents: legacyDocuments } = useAdmin()
  const listing = useProjectQuery(ownerDocumentsPath, readOwnerDocuments)
  const documents = listing.data
  const [remove, setRemove] = useState<DocumentKind | null>(null)
  const [preview, setPreview] = useState<DocumentKind | null>(null)
  const [loading, setLoading] = useState<DocumentKind | null>(null)
  const resumeInput = useRef<HTMLInputElement>(null)
  const cvInput = useRef<HTMLInputElement>(null)
  const active = preview ? documents?.[preview] : null
  const [removeError, setRemoveError] = useState("")

  async function upload(file: File, kind: DocumentKind) {
    setLoading(kind)
    try {
      if (
        !/\.pdf$/i.test(file.name) ||
        (await file.slice(0, 5).text()) !== "%PDF-"
      ) {
        toast.error("Choose a valid PDF file.")
        return
      }
      if (file.size > maxDocumentSize) {
        toast.error("Choose a PDF smaller than 1 MB.")
        return
      }
      await uploadDocument(kind, file)
      toast.success(`${documentLabels[kind]} saved.`)
      listing.retry()
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save the PDF."
      )
    } finally {
      setLoading(null)
    }
  }
  async function visibility(kind: DocumentKind, enabled: boolean) {
    setLoading(kind)
    try {
      await setDocumentEnabled(kind, enabled)
      listing.retry()
      toast.success(enabled ? "Public link enabled." : "Public link hidden.")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update visibility."
      )
    } finally {
      setLoading(null)
    }
  }

  async function confirmRemove() {
    if (!remove || loading) return
    setLoading(remove)
    setRemoveError("")
    try {
      await removeDocument(remove)
      setRemove(null)
      listing.retry()
      toast.success("Document removed.")
    } catch (error) {
      setRemoveError(
        error instanceof Error
          ? error.message
          : "Could not remove the document."
      )
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="admin-stack">
      <Heading
        title="Resume & CV"
        description="Manage the PDFs that appear on your public portfolio. PDFs previously saved in this browser can be downloaded and re-selected."
      />
      {listing.loading && <p role="status">Loading documents…</p>}
      {listing.error && (
        <div role="alert">
          <p>{listing.error.message}</p>
          <Button onClick={listing.retry}>Retry</Button>
        </div>
      )}
      {!!documents && (
        <div className="admin-analytics even">
          {(["resume", "cv"] as const).map((kind) => {
            const file = documents[kind]
            const legacy = legacyDocuments[kind]
            const recoverable =
              legacy &&
              !legacy.name.startsWith("brinto-demo-") &&
              /^data:application\/pdf;base64,[A-Za-z0-9+/]+=*$/.test(
                legacy.data
              )
            const input = kind === "resume" ? resumeInput : cvInput
            const label = documentLabels[kind]
            return (
              <section key={kind} className="admin-card admin-form-card">
                <div className="admin-card-heading">
                  <div>
                    <h2>{label}</h2>
                    <p>
                      {kind === "resume"
                        ? "A concise summary of your experience"
                        : "A detailed academic and professional record"}
                    </p>
                  </div>
                  <span className="admin-metric-icon blue">
                    <FileText size={20} />
                  </span>
                </div>
                {file ? (
                  <dl className="admin-detail">
                    <div>
                      <dt>File name</dt>
                      <dd>{file.name}</dd>
                    </div>
                    <div>
                      <dt>File type</dt>
                      <dd>PDF</dd>
                    </div>
                    <div>
                      <dt>Size</dt>
                      <dd>{(file.size / 1024).toFixed(1)} KB</dd>
                    </div>
                    <div>
                      <dt>Upload date</dt>
                      <dd>{formatDate(file.updatedAt)}</dd>
                    </div>
                  </dl>
                ) : (
                  <Empty
                    title={`No ${label} on file`}
                    detail="Choose a PDF, then enable its public link when ready."
                  />
                )}
                <input
                  ref={input}
                  type="file"
                  accept=".pdf,application/pdf"
                  hidden
                  onChange={(event) => {
                    const selected = event.target.files?.[0]
                    event.target.value = ""
                    if (selected) void upload(selected, kind)
                  }}
                />
                <div className="admin-actions">
                  <Button
                    disabled={!!loading}
                    onClick={() => input.current?.click()}
                  >
                    <Upload size={15} />
                    {loading === kind
                      ? "Reading…"
                      : file
                        ? `Replace ${label}`
                        : `Upload ${label}`}
                  </Button>
                  {file && (
                    <>
                      <Button
                        variant="outline"
                        onClick={() => setPreview(kind)}
                      >
                        <Eye size={16} /> Preview
                      </Button>
                      <a
                        href={documentPath(kind, "download", true)}
                        download={file.name}
                        className={buttonVariants({ variant: "outline" })}
                      >
                        <Download size={16} /> Download
                      </a>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="admin-delete"
                        aria-label={`Remove ${label}`}
                        onClick={() => {
                          setRemoveError("")
                          setRemove(kind)
                        }}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </>
                  )}
                </div>
                {file && (
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      disabled={!!loading}
                      checked={file.enabled}
                      onChange={(event) =>
                        void visibility(kind, event.target.checked)
                      }
                    />
                    Show {label} publicly
                  </label>
                )}
                {recoverable && (
                  <a
                    className="admin-note underline"
                    href={legacy.data}
                    download={legacy.name}
                  >
                    Download browser-saved {label}
                  </a>
                )}
                <p className="admin-note">
                  PDF only, up to 1 MiB per document.
                </p>
              </section>
            )
          })}
        </div>
      )}
      <Modal
        wide
        open={!!active}
        onClose={() => setPreview(null)}
        title={active?.name ?? "Preview PDF"}
        description="Document preview depends on your browser’s PDF viewer."
      >
        {active && preview && (
          <>
            <object
              data={documentPath(preview, "view", true)}
              type="application/pdf"
              className="admin-pdf"
              aria-label={`Preview of ${active.name}`}
            >
              <p>
                Preview unavailable in this browser. Use Download to open the
                file.
              </p>
            </object>
            <div className="admin-actions end">
              <a
                href={documentPath(preview, "download", true)}
                download={active.name}
                className={buttonVariants({ variant: "outline" })}
              >
                <Download size={16} /> Download PDF
              </a>
            </div>
          </>
        )}
      </Modal>
      <Confirm
        title={`Remove ${remove ? documentLabels[remove] : "document"}?`}
        description="This will remove the current PDF and hide its public link."
        confirmLabel="Remove"
        open={!!remove}
        pending={!!loading}
        error={removeError}
        onClose={() => setRemove(null)}
        onConfirm={confirmRemove}
      />
    </div>
  )
}
