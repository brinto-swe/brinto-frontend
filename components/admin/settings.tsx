"use client"

import { useRef, useState } from "react"
import { Download, Eye, FileText, Trash2, Upload } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { toast } from "sonner"
import { formatDate, today, type DocumentKind } from "./data"
import { saveDemo, useAdmin } from "./store"
import { Button, Confirm, Empty, Heading, Modal } from "./ui"

const documentLabels = { resume: "Resume", cv: "CV" }
const maxDocumentSize = 1024 * 1024
export function Documents() {
  const { documents } = useAdmin()
  const [remove, setRemove] = useState<DocumentKind | null>(null)
  const [preview, setPreview] = useState<DocumentKind | null>(null)
  const [loading, setLoading] = useState<DocumentKind | null>(null)
  const resumeInput = useRef<HTMLInputElement>(null)
  const cvInput = useRef<HTMLInputElement>(null)
  const active = preview ? documents[preview] : null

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
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () =>
          typeof reader.result === "string"
            ? resolve(
                reader.result.replace(/^data:[^;]*;/, "data:application/pdf;")
              )
            : reject()
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      saveDemo(
        (state) => ({
          ...state,
          documents: {
            ...state.documents,
            [kind]: { name: file.name, size: file.size, date: today(), data },
          },
        }),
        `${documentLabels[kind]} saved in this browser`
      )
    } catch {
      toast.error("Could not read that PDF. Try another file.")
    } finally {
      setLoading(null)
    }
  }
  return (
    <div className="admin-stack">
      <Heading
        title="Resume & CV"
        description="Manage downloadable documents in this browser’s demo."
      />
      <div className="admin-analytics even">
        {(["resume", "cv"] as const).map((kind) => {
          const file = documents[kind]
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
                    <dd>{formatDate(file.date)}</dd>
                  </div>
                </dl>
              ) : (
                <Empty
                  title={`No ${label} on file`}
                  detail="Choose a PDF to add it to this demo."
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
                    <Button variant="outline" onClick={() => setPreview(kind)}>
                      <Eye size={16} /> Preview
                    </Button>
                    <a
                      href={file.data}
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
                      onClick={() => setRemove(kind)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </>
                )}
              </div>
              <p className="admin-note">PDF only, up to 1 MB per document.</p>
            </section>
          )
        })}
      </div>
      <Modal
        wide
        open={!!active}
        onClose={() => setPreview(null)}
        title={active?.name ?? "Preview PDF"}
        description="Document preview depends on your browser’s PDF viewer."
      >
        {active && (
          <>
            <object
              data={active.data}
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
                href={active.data}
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
        description="This file will be removed from this browser’s demo."
        confirmLabel="Remove"
        open={!!remove}
        onClose={() => setRemove(null)}
        onConfirm={() => {
          if (
            remove &&
            saveDemo(
              (data) => ({
                ...data,
                documents: { ...data.documents, [remove]: null },
              }),
              "Document removed"
            )
          )
            setRemove(null)
        }}
      />
    </div>
  )
}
