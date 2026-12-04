import { HiOutlineArrowDownTray, HiOutlineDocumentText } from "react-icons/hi2"
import { documentPath, type PublicDocuments } from "@/data/documents-api"

export function DocumentLinks({
  documents,
  compact = false,
}: {
  documents: PublicDocuments | null
  compact?: boolean
}) {
  if (!documents?.resume && !documents?.cv) return null

  if (compact) {
    return (
      <div
        className="flex flex-wrap gap-x-4 gap-y-2"
        aria-label="Portfolio documents"
        role="group"
      >
        {(["resume", "cv"] as const).flatMap((kind) =>
          documents[kind]
            ? [
                <a
                  key={kind + "view"}
                  className="underline underline-offset-4"
                  href={documentPath(kind, "view")}
                  target="_blank"
                  rel="noreferrer"
                >
                  View {kind === "cv" ? "CV" : "Resume"}
                </a>,
                <a
                  key={kind + "download"}
                  className="underline underline-offset-4"
                  href={documentPath(kind, "download")}
                >
                  Download {kind === "cv" ? "CV" : "Resume"}
                </a>,
              ]
            : []
        )}
      </div>
    )
  }

  const download = documents.resume ? "resume" : "cv"
  const view = documents.cv ? "cv" : "resume"

  return (
    <div className="hero-actions" aria-label="Portfolio documents" role="group">
      <a
        className="portfolio-button portfolio-button--primary"
        href={documentPath(download, "download")}
      >
        <HiOutlineArrowDownTray aria-hidden="true" /> Download{" "}
        {download === "resume" ? "Resume" : "CV"}
      </a>
      <a
        className="portfolio-button portfolio-button--outline"
        href={documentPath(view, "view")}
        target="_blank"
        rel="noreferrer"
      >
        <HiOutlineDocumentText aria-hidden="true" /> View{" "}
        {view === "cv" ? "CV" : "Resume"}
      </a>
    </div>
  )
}
