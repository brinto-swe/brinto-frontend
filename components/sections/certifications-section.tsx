"use client"

import { useEffect, useState } from "react"
import { HiOutlineArrowRight, HiOutlineCheckBadge } from "react-icons/hi2"
import { SectionHeading, Wave } from "@/components/shared/portfolio-ui"
import { Dialog, DialogTrigger } from "@/components/ui/dialog"
import {
  certificateCategories,
  certificateGalleryLimit,
  discoverPublishedCertificateCategories,
  publicCertificationListPath,
  readPublicCertificationList,
  type CertificateCategory,
  type PublicCertificate,
  type PublicCertificatePage,
} from "@/data/certifications-api"
import { useProjectQuery } from "@/hooks/use-project-query"
import {
  CertificateDate,
  CertificatePreview,
  CertificationDialog,
} from "./certification-dialog"

const categories = Object.keys(certificateCategories) as CertificateCategory[]

function CertificationCard({
  certificate,
  index,
}: {
  certificate: PublicCertificate
  index: number
}) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <article
        className="portfolio-card certification-card"
        data-stagger={index % 3}
      >
        <CertificatePreview image={certificate.image} />
        <div className="certification-copy">
          <h3>
            <DialogTrigger
              className="project-card-trigger"
              aria-label={`View certificate details for ${certificate.title}`}
            >
              {certificate.title} <HiOutlineArrowRight aria-hidden="true" />
            </DialogTrigger>
          </h3>
          <p>{certificate.issuer}</p>
          <div className="certification-meta">
            {certificate.category && (
              <span className="status-pill">
                {certificateCategories[certificate.category]}
              </span>
            )}
            {certificate.featured && (
              <span className="status-pill certification-featured">
                Featured
              </span>
            )}
            {certificate.issueDate && (
              <span className="certification-issue-date">
                <CertificateDate date={certificate.issueDate} />
              </span>
            )}
          </div>
        </div>
      </article>
      <CertificationDialog certificate={certificate} open={open} />
    </Dialog>
  )
}

export function CertificationsSection({
  initialPage,
  initialLoading = false,
}: {
  initialPage: PublicCertificatePage | null
  initialLoading?: boolean
}) {
  const [category, setCategory] = useState<CertificateCategory | "">("")
  const [page, setPage] = useState(1)
  const [retryInitial, setRetryInitial] = useState(false)
  const filtered = category !== "" || page !== 1
  const baseline = useProjectQuery(
    retryInitial ? publicCertificationListPath() : null,
    readPublicCertificationList
  )
  const request = useProjectQuery(
    filtered ? publicCertificationListPath(category, page) : null,
    readPublicCertificationList
  )
  const all = retryInitial ? baseline.data : initialPage
  const listing = filtered ? request.data : all
  const loading =
    initialLoading || (filtered ? request.loading : baseline.loading)
  const [discovery, setDiscovery] = useState<{
    source: PublicCertificatePage
    categories: CertificateCategory[]
  }>()
  useEffect(() => {
    if (!all || all.total <= all.items.length) return
    const controller = new AbortController()
    void discoverPublishedCertificateCategories(all, controller.signal).then(
      (categories) => {
        if (!controller.signal.aborted)
          setDiscovery({ source: all, categories })
      }
    )
    return () => controller.abort()
  }, [all])
  const visibleCategories = categories.filter(
    (key) =>
      key === category ||
      all?.items.some((item) => item.category === key) ||
      listing?.items.some((item) => item.category === key) ||
      (discovery?.source === all && discovery?.categories.includes(key))
  )

  function retry() {
    if (filtered) request.retry()
    else if (retryInitial) baseline.retry()
    else setRetryInitial(true)
  }

  return (
    <section
      id="certifications"
      className="portfolio-section certifications-section"
      aria-labelledby="certifications-title"
    >
      <div className="portfolio-container">
        <SectionHeading
          id="certifications-title"
          label="My Certifications"
          title="Certifications &"
          accent="Achievements"
          icon={HiOutlineCheckBadge}
        />
        {!!visibleCategories.length && (
          <div
            className="project-filters"
            role="group"
            aria-label="Certificate categories"
          >
            {(["", ...visibleCategories] as const).map((key) => (
              <button
                type="button"
                key={key}
                aria-pressed={category === key}
                onClick={() => {
                  setCategory(key)
                  setPage(1)
                }}
              >
                {key ? certificateCategories[key] : "All certificates"}
              </button>
            ))}
          </div>
        )}
        {loading ? (
          <>
            <p className="sr-only" role="status">
              Loading certificates…
            </p>
            <div className="certification-grid" aria-hidden="true">
              {Array.from(
                {
                  length: Math.min(
                    certificateGalleryLimit,
                    Math.max(1, all?.total ?? 3)
                  ),
                },
                (_, index) => (
                  <div
                    key={index}
                    className="portfolio-card certification-card certification-skeleton"
                  >
                    <div className="certification-preview" />
                    <div className="certification-copy">
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                )
              )}
            </div>
          </>
        ) : !listing ? (
          <div className="certification-state" role="alert">
            <p>Certifications are temporarily unavailable.</p>
            <button
              type="button"
              className="portfolio-button portfolio-button--outline"
              onClick={retry}
            >
              Try again
            </button>
          </div>
        ) : listing.items.length === 0 ? (
          <div className="certification-state" role="status">
            <p>
              {category
                ? "No published certificates in this category."
                : page > 1
                  ? "No certificates left on this page."
                  : "No published certificates yet."}
            </p>
          </div>
        ) : (
          <div
            className="certification-grid certification-results"
            key={category + page}
          >
            {listing.items.map((certificate, index) => (
              <CertificationCard
                key={certificate.id}
                certificate={certificate}
                index={index}
              />
            ))}
          </div>
        )}
        {(page > 1 || (listing && page * listing.limit < listing.total)) && (
          <nav
            className="certification-pagination"
            aria-label="Certificate pages"
          >
            <button
              type="button"
              className="portfolio-button portfolio-button--outline"
              disabled={page === 1 || loading}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span aria-live="polite">Page {page}</span>
            <button
              type="button"
              className="portfolio-button portfolio-button--outline"
              disabled={
                !listing || loading || page * listing.limit >= listing.total
              }
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </nav>
        )}
      </div>
      <Wave />
    </section>
  )
}
