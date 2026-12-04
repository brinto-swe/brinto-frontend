"use client"

import Image from "next/image"
import { useRef, useState } from "react"
import {
  HiOutlineArrowTopRightOnSquare,
  HiOutlineDocumentCheck,
  HiOutlineXMark,
} from "react-icons/hi2"
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  certificateCategories,
  CertificationApiError,
  publicCertificationPath,
  readPublicCertification,
  type PublicCertificate,
} from "@/data/certifications-api"
import { useProjectQuery } from "@/hooks/use-project-query"

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
})

export function CertificateDate({ date }: { date: string }) {
  const value = new Date(`${date}T00:00:00Z`)
  return Number.isFinite(value.getTime()) ? (
    <time dateTime={date}>{dateFormat.format(value)}</time>
  ) : null
}

export function CertificatePreview({
  image,
  detail = false,
}: {
  image: PublicCertificate["image"]
  detail?: boolean
}) {
  const [failed, setFailed] = useState<string | null>(null)
  return (
    <div className="certification-preview">
      {image && image.imageUrl !== failed ? (
        <Image
          src={image.imageUrl}
          width={image.width}
          height={image.height}
          alt={image.altText}
          sizes={
            detail
              ? "(max-width: 780px) 92vw, 740px"
              : "(max-width: 510px) 92vw, (max-width: 900px) 45vw, 30vw"
          }
          unoptimized
          onError={() => setFailed(image.imageUrl)}
        />
      ) : (
        <HiOutlineDocumentCheck aria-hidden="true" />
      )}
    </div>
  )
}

function verificationHref(value?: string) {
  if (
    !value ||
    !/^https?:\/\/[^/?#]/i.test(value) ||
    /[\s\\\u0000-\u001f\u007f]/u.test(value)
  )
    return undefined
  try {
    const url = new URL(value)
    if (
      url.hostname &&
      !url.username &&
      !url.password &&
      !/^https?:\/\/[^/?#]*@/i.test(value)
    )
      return value
  } catch {
    return undefined
  }
}

export function CertificationDialog({
  certificate,
  open,
}: {
  certificate: PublicCertificate
  open: boolean
}) {
  const closeButton = useRef<HTMLButtonElement>(null)
  const detail = useProjectQuery(
    open ? publicCertificationPath(certificate.id) : null,
    readPublicCertification
  )
  const result = detail.data
  const record = result ?? certificate
  const unavailable =
    detail.error instanceof CertificationApiError && detail.error.status === 404
  const href = verificationHref(result?.verificationUrl)

  return (
    <DialogContent
      className="project-dialog certification-dialog"
      showCloseButton={false}
      initialFocus={closeButton}
    >
      <div className="project-dialog-header">
        <div>
          {(record.category || record.featured) && (
            <div className="project-dialog-badges">
              {record.category && (
                <span>{certificateCategories[record.category]}</span>
              )}
              {record.featured && (
                <span className="project-dialog-featured">Featured</span>
              )}
            </div>
          )}
          <DialogTitle className="project-dialog-title">
            {record.title}
          </DialogTitle>
          <DialogDescription className="certification-dialog-issuer">
            {record.issuer}
          </DialogDescription>
        </div>
        <DialogClose className="project-dialog-close" ref={closeButton}>
          <HiOutlineXMark aria-hidden="true" />
          <span>Close</span>
        </DialogClose>
      </div>
      <div
        className="project-dialog-body"
        role="region"
        aria-label="Certificate details"
        tabIndex={0}
        aria-busy={detail.loading}
      >
        {detail.loading ? (
          <p role="status">Loading certificate details…</p>
        ) : detail.error ? (
          <div className="certification-state" role="alert">
            <p>
              {unavailable
                ? "This certificate is no longer available."
                : "Certificate details are temporarily unavailable."}
            </p>
            {!unavailable && (
              <button
                className="portfolio-button portfolio-button--outline"
                onClick={detail.retry}
              >
                Try again
              </button>
            )}
          </div>
        ) : result ? (
          <>
            <CertificatePreview image={result.image} detail />
            {result.description.trim() && (
              <p className="project-dialog-description">{result.description}</p>
            )}
            {(result.issueDate ||
              result.expirationDate ||
              result.credentialId) && (
              <dl className="certification-detail-meta">
                {result.issueDate && (
                  <div>
                    <dt>Issued</dt>
                    <dd>
                      <CertificateDate date={result.issueDate} />
                    </dd>
                  </div>
                )}
                {result.expirationDate && (
                  <div>
                    <dt>Expires</dt>
                    <dd>
                      <CertificateDate date={result.expirationDate} />
                    </dd>
                  </div>
                )}
                {/* Public detail includes this field only when the owner has opted in. */}
                {result.credentialId && (
                  <div>
                    <dt>Credential ID</dt>
                    <dd>{result.credentialId}</dd>
                  </div>
                )}
              </dl>
            )}
            {href && (
              <div>
                <a
                  className="project-link"
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                >
                  Verify credential{" "}
                  <HiOutlineArrowTopRightOnSquare aria-hidden="true" />
                </a>
              </div>
            )}
          </>
        ) : null}
      </div>
    </DialogContent>
  )
}
