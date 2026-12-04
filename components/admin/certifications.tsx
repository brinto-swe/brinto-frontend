"use client"

import { useRef, useState, type FormEvent } from "react"
import {
  Archive,
  FilePenLine,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import {
  certificateCategories,
  certificateStatuses,
  certificationChanges,
  certificationListPath,
  certificationPath,
  CertificationApiError,
  changeCertificationStatus,
  createCertification,
  deleteCertification,
  readCertification,
  readCertificationList,
  updateCertification,
  type AdminCertificate,
  type CertificateCategory,
  type CertificateInput,
  type CertificateStatus,
} from "@/data/certifications-api"
import { useProjectQuery } from "@/hooks/use-project-query"
import { AdminImageUploader, type UploadedImage } from "./image-uploader"
import {
  Badge,
  Button,
  Confirm,
  Empty,
  Fields,
  Heading,
  Modal,
  RowActions,
  Thumbnail,
  type Field,
} from "./ui"

const categories = Object.entries(certificateCategories)
const statuses = Object.keys(certificateStatuses) as CertificateStatus[]
const fields: Field[] = [
  { key: "title", label: "Certificate title", required: true },
  { key: "issuer", label: "Issuing organization", required: true },
  { key: "issueDate", label: "Issue date", type: "date" },
  { key: "expirationDate", label: "Expiration date", type: "date" },
  { key: "description", label: "Description", type: "textarea", wide: true },
  { key: "credentialId", label: "Credential ID" },
  { key: "verificationUrl", label: "Verification URL", type: "url" },
  {
    key: "showCredentialId",
    label: "Show credential ID publicly",
    type: "switch",
    wide: true,
  },
  { key: "featured", label: "Featured", type: "switch", wide: true },
]
const statusActions = {
  draft: {
    label: "Return to draft",
    icon: FilePenLine,
    notice: "Certificate returned to draft.",
  },
  published: { label: "Publish", icon: Send, notice: "Certificate published." },
  archived: {
    label: "Archive",
    icon: Archive,
    notice: "Certificate archived.",
  },
}

function formValues(entry?: AdminCertificate) {
  return {
    title: entry?.title ?? "",
    issuer: entry?.issuer ?? "",
    category: entry?.category ?? "",
    issueDate: entry?.issueDate ?? "",
    expirationDate: entry?.expirationDate ?? "",
    description: entry?.description ?? "",
    credentialId: entry?.credentialId ?? "",
    verificationUrl: entry?.verificationUrl ?? "",
    showCredentialId: String(entry?.showCredentialId ?? false),
    featured: String(entry?.featured ?? false),
    displayOrder: entry ? String(entry.displayOrder) : "",
    altText: entry?.image?.altText ?? "",
  }
}

function payload(
  values: ReturnType<typeof formValues>,
  image: UploadedImage | null
): CertificateInput {
  return {
    title: values.title.trim(),
    issuer: values.issuer.trim(),
    category: (values.category || null) as CertificateCategory | null,
    issueDate: values.issueDate || null,
    expirationDate: values.expirationDate || null,
    description: values.description.trim(),
    credentialId: values.credentialId.trim(),
    verificationUrl: values.verificationUrl.trim(),
    showCredentialId: values.showCredentialId === "true",
    featured: values.featured === "true",
    ...(values.displayOrder && { displayOrder: Number(values.displayOrder) }),
    image: image
      ? { assetId: image.assetId, altText: values.altText.trim() }
      : null,
  }
}

function Editor({
  entry,
  etag,
  onClose,
  onSaved,
  setPending,
}: {
  entry?: AdminCertificate
  etag?: string
  onClose: () => void
  onSaved: () => void
  setPending: (saving: boolean) => void
}) {
  const [values, setValues] = useState(() => formValues(entry))
  const [image, setImage] = useState<UploadedImage | null>(entry?.image ?? null)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const createKey = useRef<string>(null)
  const next = payload(values, image)
  const edits = entry
    ? certificationChanges(payload(formValues(entry), entry.image), next)
    : next
  const stale = error instanceof CertificationApiError && error.stale
  const uploadChanged = image && image.assetId !== entry?.image?.assetId

  function change(key: string, value: string) {
    setValues((previous) => ({ ...previous, [key]: value }))
    if (
      !stale &&
      !(
        error instanceof CertificationApiError &&
        error.code === "CERTIFICATION_REQUEST_CONFLICT"
      )
    )
      setError(null)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (uploading || saving || stale || !Object.keys(edits).length) return
    setError(null)
    setSaving(true)
    setPending(true)
    try {
      if (entry) {
        if (!etag)
          throw new Error("Reload the saved certificate before editing it.")
        await updateCertification(entry.id, edits, etag)
      } else {
        createKey.current ??= crypto.randomUUID()
        await createCertification(next, createKey.current)
      }
      toast.success(
        entry ? "Certificate updated." : "Certificate saved as draft."
      )
      onSaved()
    } catch (error) {
      setError(
        error instanceof Error
          ? error
          : new Error("Certificate save failed. Try again.")
      )
    } finally {
      setSaving(false)
      setPending(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      <fieldset disabled={saving} className="min-w-0 space-y-4">
        <div className="admin-fields">
          <div className="admin-field">
            <label htmlFor="certificate-category">Category *</label>
            <select
              id="certificate-category"
              required
              value={values.category}
              onChange={(event) => change("category", event.target.value)}
            >
              <option value="">Choose a category</option>
              {categories.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="admin-field">
            <label htmlFor="certificate-order">Display order</label>
            <Input
              id="certificate-order"
              type="number"
              min={-1000000}
              max={1000000}
              value={values.displayOrder}
              placeholder={entry ? undefined : "Automatically assigned"}
              onChange={(event) => change("displayOrder", event.target.value)}
            />
          </div>
        </div>
        <Fields fields={fields} values={values} onChange={change} />
        <AdminImageUploader
          purpose="certification-thumbnail"
          label="Certificate image"
          value={image}
          onChange={(value) => {
            setImage(value)
            if (!stale) setError(null)
          }}
          onUploadingChange={setUploading}
        />
        {image && (
          <div className="admin-field">
            <label htmlFor="certificate-alt">Image alt text</label>
            <Input
              id="certificate-alt"
              value={values.altText}
              maxLength={500}
              onChange={(event) => change("altText", event.target.value)}
            />
          </div>
        )}
      </fieldset>
      {error && (
        <div className="space-y-2 text-sm text-destructive" role="alert">
          <p>{error.message}</p>
          {error instanceof CertificationApiError &&
            Object.keys(error.fields).length > 0 && (
              <ul className="list-disc space-y-1 pl-5">
                {Object.entries(error.fields).map(([field, message]) => (
                  <li key={field}>
                    {fields.find((item) => item.key === field)?.label ?? field}:{" "}
                    {message}
                  </li>
                ))}
              </ul>
            )}
          {error instanceof CertificationApiError &&
            error.code === "CERTIFICATION_REQUEST_CONFLICT" && (
              <p>
                Check the certificate list for the original submission before
                starting another record.
              </p>
            )}
          {uploadChanged && (
            <p>
              The uploaded image is still available. If the save did not reach
              the server, it remains unattached. You can retry with this image.
            </p>
          )}
        </div>
      )}
      <div className="admin-actions end">
        <Button
          type="button"
          variant="outline"
          disabled={saving}
          onClick={onClose}
        >
          {stale ? "Close" : "Cancel"}
        </Button>
        <Button
          type="submit"
          disabled={saving || uploading || stale || !Object.keys(edits).length}
        >
          {saving ? "Saving…" : entry ? "Save changes" : "Save draft"}
        </Button>
      </div>
    </form>
  )
}

type PendingAction = {
  item: AdminCertificate
  status: CertificateStatus | "delete"
}

export function CertificationsAdmin({
  find,
  status,
  create,
}: {
  find: string
  status: string
  create: boolean
}) {
  const [query, setQuery] = useState(find)
  const [category, setCategory] = useState("")
  const [filter, setFilter] = useState(
    () => statuses.find((value) => value === status.toLowerCase()) ?? ""
  )
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState<string | null | undefined>(
    create ? null : undefined
  )
  const [saving, setSaving] = useState(false)
  const [action, setAction] = useState<PendingAction | null>(null)
  const [mutating, setMutating] = useState(false)
  const [actionError, setActionError] = useState("")
  const listing = useProjectQuery(
    certificationListPath(query, category, filter, page),
    readCertificationList,
    200
  )
  const detail = useProjectQuery(
    editor ? certificationPath(editor) : null,
    readCertification
  )
  const data = listing.data
  const rows = data?.items ?? []

  function closeEditor() {
    setEditor(undefined)
    listing.retry()
  }

  async function confirm() {
    if (!action || mutating) return
    setMutating(true)
    setActionError("")
    try {
      const current = await readCertification(certificationPath(action.item.id))
      if (current.item.updatedAt !== action.item.updatedAt) {
        throw new CertificationApiError(
          409,
          "This certificate changed. Close this confirmation and review the updated record.",
          {},
          "CERTIFICATION_CHANGED"
        )
      }
      if (action.status === "delete") {
        await deleteCertification(current.item.id, current.etag)
        toast.success("Certificate deleted.")
      } else {
        await changeCertificationStatus(
          current.item.id,
          action.status,
          current.etag
        )
        toast.success(statusActions[action.status].notice)
      }
      if (
        page > 1 &&
        rows.length === 1 &&
        (action.status === "delete" || filter)
      )
        setPage(page - 1)
      setAction(null)
      listing.retry()
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "The change could not be saved."
      )
      if (error instanceof CertificationApiError && error.stale) listing.retry()
    } finally {
      setMutating(false)
    }
  }

  function choose(item: AdminCertificate, status: PendingAction["status"]) {
    setActionError("")
    setAction({ item, status })
  }

  return (
    <div className="admin-stack">
      <Heading
        title="Certifications"
        description="Manage your credentials and publication status."
      >
        <Button onClick={() => setEditor(null)}>
          <Plus size={17} /> Add certificate
        </Button>
      </Heading>
      <div className="admin-toolbar">
        <div className="admin-search-field">
          <Search size={16} />
          <Input
            aria-label="Search certificates"
            placeholder="Search certificates…"
            maxLength={200}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          aria-label="Filter certificates by category"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All categories</option>
          {categories.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter certificates by status"
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value as CertificateStatus | "")
            setPage(1)
          }}
        >
          <option value="">All statuses</option>
          {statuses.map((key) => (
            <option key={key} value={key}>
              {certificateStatuses[key]}
            </option>
          ))}
        </select>
      </div>
      {data && (
        <div
          className="flex flex-wrap gap-2"
          aria-label="Certificate status counts"
        >
          {statuses.map((key) => (
            <Badge key={key}>
              {certificateStatuses[key]} {data.countsByStatus[key]}
            </Badge>
          ))}
        </div>
      )}
      <div className="admin-card">
        {listing.loading && (
          <p className="p-4" role="status">
            Loading certificates…
          </p>
        )}
        {listing.error && (
          <div className="space-y-3 p-4">
            <p role="alert">{listing.error.message}</p>
            <Button variant="outline" onClick={listing.retry}>
              Retry
            </Button>
          </div>
        )}
        {data &&
          (rows.length ? (
            <div
              className="admin-table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Certificates"
            >
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Certificate</th>
                    <th scope="col">Issuer</th>
                    <th scope="col">Category</th>
                    <th scope="col">Issue date</th>
                    <th scope="col">Status</th>
                    <th scope="col">Featured</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((item) => (
                    <tr key={item.id}>
                      <th scope="row">
                        <span className="admin-name">
                          <Thumbnail src={item.image?.imageUrl} />
                          {item.title}
                        </span>
                      </th>
                      <td>{item.issuer}</td>
                      <td>
                        {item.category
                          ? certificateCategories[item.category]
                          : "—"}
                      </td>
                      <td>
                        {item.issueDate ? (
                          <time dateTime={item.issueDate}>
                            {item.issueDate}
                          </time>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <Badge
                          tone={
                            item.status === "published" ? "green" : "neutral"
                          }
                        >
                          {certificateStatuses[item.status]}
                        </Badge>
                      </td>
                      <td>{item.featured ? "Yes" : "No"}</td>
                      <td>
                        <RowActions
                          label={item.title}
                          actions={[
                            {
                              name: "Edit",
                              icon: Pencil,
                              run: () => setEditor(item.id),
                            },
                            ...statuses
                              .filter((key) => key !== item.status)
                              .map((key) => ({
                                name: statusActions[key].label,
                                icon: statusActions[key].icon,
                                run: () => choose(item, key),
                              })),
                            {
                              name: "Delete",
                              icon: Trash2,
                              danger: true,
                              run: () => choose(item, "delete"),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty
              title={
                query.trim() || category || filter
                  ? "No matching certificates"
                  : "No certificates yet"
              }
              detail={
                query.trim() || category || filter
                  ? "Try a different search or change your filters."
                  : "Add your first certificate to get started."
              }
            />
          ))}
      </div>
      {data && (page > 1 || data.total > data.limit) && (
        <div className="admin-actions end">
          <Button
            variant="outline"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <span>Page {data.page}</span>
          <Button
            variant="outline"
            disabled={page * data.limit >= data.total}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
      <Modal
        wide
        open={editor !== undefined}
        onClose={() => {
          if (!saving) closeEditor()
        }}
        title={editor ? "Edit certificate" : "Add certificate"}
        description={
          editor
            ? "Update the credential and its preview image."
            : "New certificates start as drafts."
        }
      >
        {detail.loading && <p role="status">Loading certificate…</p>}
        {detail.error && (
          <div className="space-y-3">
            <p role="alert">{detail.error.message}</p>
            <Button variant="outline" onClick={detail.retry}>
              Retry
            </Button>
          </div>
        )}
        {(editor === null || (editor !== undefined && detail.data)) && (
          <Editor
            key={editor ?? "new"}
            entry={detail.data?.item}
            etag={detail.data?.etag}
            onClose={closeEditor}
            onSaved={() => {
              if (!editor) setPage(1)
              closeEditor()
            }}
            setPending={setSaving}
          />
        )}
      </Modal>
      <Confirm
        open={!!action}
        title={
          action?.status === "delete"
            ? "Delete certificate?"
            : action
              ? `${statusActions[action.status as CertificateStatus].label}?`
              : ""
        }
        description={
          action?.status === "delete"
            ? `Delete “${action.item.title}” from Certifications? The uploaded image will be retained.`
            : action
              ? `Change “${action.item.title}” to ${certificateStatuses[action.status as CertificateStatus].toLowerCase()}?`
              : ""
        }
        confirmLabel={
          action?.status === "delete"
            ? "Delete"
            : action
              ? statusActions[action.status as CertificateStatus].label
              : undefined
        }
        confirmVariant={action?.status === "delete" ? "destructive" : "default"}
        pending={mutating}
        error={actionError}
        onClose={() => setAction(null)}
        onConfirm={confirm}
      />
    </div>
  )
}
