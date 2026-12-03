"use client"

import { useEffect, useRef, useState } from "react"
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useProjectQuery } from "@/hooks/use-project-query"
import {
  changeProjectStatus,
  deleteProject,
  projectListPath,
  projectPath,
  projectSlug,
  projectStatuses,
  projectTypes,
  ProjectApiError,
  readProject,
  readProjectList,
  safeProjectLink,
  saveProject,
  type AdminProject,
  type Project,
  type ProjectLink,
  type ProjectStatus,
  type ProjectType,
} from "@/data/projects-api"
import { AdminImageUploader } from "./image-uploader"
import {
  Badge,
  Button,
  Confirm,
  Empty,
  Heading,
  Modal,
  RowActions,
  Thumbnail,
} from "./ui"

const statuses = Object.keys(projectStatuses) as ProjectStatus[]
const categories = Object.keys(projectTypes) as ProjectType[]
const blank: Project = {
  title: "",
  slug: "",
  shortDescription: "",
  description: "",
  categories: [],
  technologies: [],
  links: [],
  image: null,
  displayOrder: 0,
  featured: false,
}
const categoryOptions = categories.map((key) => (
  <option key={key} value={key}>
    {projectTypes[key]}
  </option>
))
const statusBadge = (status: ProjectStatus) => (
  <Badge
    tone={
      status === "published"
        ? "green"
        : status === "draft"
          ? "amber"
          : "neutral"
    }
  >
    {projectStatuses[status]}
  </Badge>
)
const errorMessage = (error: unknown) =>
  error instanceof ProjectApiError
    ? error.message
    : "Projects are temporarily unavailable."

function Failure({ error, retry }: { error: Error; retry?: () => void }) {
  return (
    <div className="space-y-2" role="alert">
      <p>{errorMessage(error)}</p>
      {error instanceof ProjectApiError &&
        Object.keys(error.fields).length > 0 && (
          <ul className="list-disc ps-5">
            {Object.entries(error.fields).map(([field, message]) => (
              <li key={field}>
                <strong>{field}</strong> — {message}
              </li>
            ))}
          </ul>
        )}
      {retry && (
        <Button variant="outline" onClick={retry}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function Projects({
  find = "",
  create = false,
}: {
  find?: string
  create?: boolean
}) {
  const [query, setQuery] = useState(find)
  const [category, setCategory] = useState("")
  const [status, setStatus] = useState("")
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState<string | null>(create ? "new" : null)
  const [preview, setPreview] = useState<string | null>(null)
  const [remove, setRemove] = useState<AdminProject | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState("")
  const deleteLock = useRef(false)
  const list = useProjectQuery(
    projectListPath(query, category, status, page),
    readProjectList,
    query ? 200 : 0
  )
  const detail = useProjectQuery(
    editor && editor !== "new" ? projectPath(editor) : null,
    readProject
  )
  const previewResult = useProjectQuery(
    preview ? projectPath(preview) : null,
    readProject
  )
  const result = list.data
  const rows = result?.items ?? []

  async function confirmDelete() {
    if (!remove || deleteLock.current) return
    deleteLock.current = true
    setDeleting(true)
    setDeleteError("")
    try {
      await deleteProject(remove.id)
      setRemove(null)
      if (rows.length === 1 && page > 1) setPage(page - 1)
      else list.retry()
      toast.success("Project deleted")
    } catch (error) {
      setDeleteError(errorMessage(error))
    } finally {
      deleteLock.current = false
      setDeleting(false)
    }
  }

  return (
    <div className="admin-stack">
      <Heading
        title="Projects"
        description="Curate your portfolio projects and choose which work to feature."
      >
        <Button onClick={() => setEditor("new")}>
          <Plus size={16} /> Add project
        </Button>
      </Heading>
      <div className="admin-toolbar">
        <div className="admin-search-field">
          <Search size={16} />
          <Input
            aria-label="Search projects"
            placeholder="Search projects…"
            value={query}
            maxLength={200}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          aria-label="Filter projects by category"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All categories</option>
          {categoryOptions}
        </select>
        <select
          aria-label="Filter projects by status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All statuses</option>
          {statuses.map((key) => (
            <option key={key} value={key}>
              {projectStatuses[key]}
            </option>
          ))}
        </select>
      </div>
      {result && (
        <p role="status" aria-label="Project status counts">
          {statuses
            .map(
              (key) => `${projectStatuses[key]} ${result.countsByStatus[key]}`
            )
            .join(" · ")}
        </p>
      )}
      <div className="admin-card">
        {list.loading ? (
          <p role="status" className="p-4">
            Loading projects…
          </p>
        ) : list.error ? (
          <div className="p-4">
            <Failure error={list.error} retry={list.retry} />
          </div>
        ) : rows.length ? (
          <div
            className="admin-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Projects table"
          >
            <table className="admin-table">
              <thead>
                <tr>
                  {[
                    "Project",
                    "Category",
                    "Technology stack",
                    "Featured",
                    "Order",
                    "Status",
                    "Actions",
                  ].map((label) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <th scope="row">
                      <span className="admin-name">
                        <Thumbnail src={row.image?.src} />
                        <span>{row.title || "Untitled draft"}</span>
                      </span>
                    </th>
                    <td>
                      {row.categories
                        .map((key) => projectTypes[key])
                        .join(", ") || "—"}
                    </td>
                    <td>{row.technologies.join(", ") || "—"}</td>
                    <td>{row.featured ? "Yes" : "—"}</td>
                    <td>{row.displayOrder}</td>
                    <td>{statusBadge(row.status)}</td>
                    <td>
                      <RowActions
                        label={row.title || "Untitled draft"}
                        actions={[
                          {
                            name: "Preview",
                            icon: Eye,
                            run: () => setPreview(row.id),
                          },
                          {
                            name: "Edit",
                            icon: Pencil,
                            run: () => setEditor(row.id),
                          },
                          {
                            name: "Delete",
                            icon: Trash2,
                            danger: true,
                            run: () => {
                              setDeleteError("")
                              setRemove(row)
                            },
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
              query || category || status
                ? "No matching projects"
                : "No projects yet"
            }
            detail={
              query || category || status
                ? "Try another search or filter."
                : "Add your first project to get started."
            }
          />
        )}
        {result && (rows.length > 0 || page > 1) && (
          <div className="admin-pagination">
            <span>
              {result.total} {result.total === 1 ? "project" : "projects"}
            </span>
            <div className="admin-actions">
              <Button
                variant="outline"
                size="icon-sm"
                disabled={page === 1}
                aria-label="Previous page"
                onClick={() => setPage(page - 1)}
              >
                <ArrowLeft size={16} />
              </Button>
              <span>Page {page}</span>
              <Button
                variant="outline"
                size="icon-sm"
                disabled={page * result.limit >= result.total}
                aria-label="Next page"
                onClick={() => setPage(page + 1)}
              >
                <ArrowRight size={16} />
              </Button>
            </div>
          </div>
        )}
      </div>
      {editor === "new" || detail.data ? (
        <ProjectEditor
          key={editor}
          existing={detail.data?.item}
          close={() => setEditor(null)}
          saved={() => {
            setEditor(null)
            list.retry()
          }}
        />
      ) : (
        editor && (
          <Modal
            open
            title="Edit project"
            description="Load the project before editing."
            onClose={() => setEditor(null)}
          >
            {detail.error ? (
              <Failure error={detail.error} retry={detail.retry} />
            ) : (
              <p role="status">Loading project…</p>
            )}
          </Modal>
        )
      )}
      <Modal
        open={!!preview}
        title="Project preview"
        description="Review the project details and public links."
        onClose={() => setPreview(null)}
      >
        {previewResult.error ? (
          <Failure error={previewResult.error} retry={previewResult.retry} />
        ) : previewResult.data ? (
          <div className="space-y-3">
            <Thumbnail src={previewResult.data.item.image?.src} />
            <h3 className="font-semibold">
              {previewResult.data.item.title || "Untitled draft"}
            </h3>
            <p>{previewResult.data.item.shortDescription}</p>
            <p className="whitespace-pre-line">
              {previewResult.data.item.description}
            </p>
            {previewResult.data.item.links
              .filter(({ url }) => safeProjectLink(url))
              .map(({ label, url }, index) => (
                <a
                  key={index}
                  className="mr-3 underline"
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {label}
                </a>
              ))}
          </div>
        ) : (
          <p role="status">Loading project…</p>
        )}
      </Modal>
      <Confirm
        title="Delete project?"
        description={`“${remove?.title || "Untitled draft"}” will be permanently removed.`}
        open={!!remove}
        onClose={() => setRemove(null)}
        onConfirm={confirmDelete}
        error={deleteError}
        pending={deleting}
        confirmLabel={deleting ? "Deleting…" : "Delete"}
      />
    </div>
  )
}

function toProject(existing?: AdminProject): Project {
  if (!existing) return blank
  const {
    title,
    slug,
    shortDescription,
    description,
    categories,
    technologies,
    image,
    links,
    displayOrder,
    featured,
  } = existing
  return {
    title,
    slug,
    shortDescription,
    description,
    categories,
    technologies,
    image,
    links,
    displayOrder,
    featured,
  }
}

function ProjectEditor({
  existing,
  close,
  saved,
}: {
  existing?: AdminProject
  close: () => void
  saved: () => void
}) {
  const [draft, setDraft] = useState(() => toProject(existing))
  const [stack, setStack] = useState(() => draft.technologies.join(", "))
  const [slugEdited, setSlugEdited] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<Error>()
  const lock = useRef(false)
  const original = toProject(existing)
  const dirty =
    uploading ||
    JSON.stringify(draft) !== JSON.stringify(original) ||
    stack !== original.technologies.join(", ")
  useEffect(() => {
    if (!dirty && !busy) return
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", beforeUnload)
    return () => window.removeEventListener("beforeunload", beforeUnload)
  }, [dirty, busy])

  function patch<T extends keyof Project>(key: T, value: Project[T]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }
  function editLink(index: number, update: Partial<ProjectLink>) {
    patch(
      "links",
      draft.links.map((link, position) =>
        position === index ? { ...link, ...update } : link
      )
    )
  }
  function moveLink(index: number, next: number) {
    const links = [...draft.links]
    const [link] = links.splice(index, 1)
    links.splice(next, 0, link)
    patch("links", links)
  }
  function dismiss() {
    if (
      !lock.current &&
      (!dirty || window.confirm("Discard unsaved project changes?"))
    )
      close()
  }
  async function submit(status?: ProjectStatus) {
    if (lock.current || uploading || (status && !existing)) return
    lock.current = true
    setBusy(true)
    setError(undefined)
    try {
      if (status && existing) await changeProjectStatus(existing.id, status)
      else
        await saveProject(
          {
            ...draft,
            technologies: stack
              .split(",")
              .map((value) => value.trim())
              .filter(Boolean),
          },
          existing?.id
        )
      toast.success(
        status
          ? `Project status changed to ${projectStatuses[status]}`
          : "Project saved"
      )
      saved()
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure
          : new Error("Project could not be saved.")
      )
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const image = draft.image
  return (
    <Modal
      wide
      open
      title={existing ? "Edit project" : "Add project"}
      description="Manage the project details, cover, and public links."
      onClose={dismiss}
    >
      {error && <Failure error={error} />}
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <fieldset disabled={busy} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              Project title
              <Input
                value={draft.title}
                maxLength={200}
                onChange={(event) => {
                  const title = event.target.value
                  setDraft((current) => ({
                    ...current,
                    title,
                    slug:
                      existing || slugEdited
                        ? current.slug
                        : projectSlug(title),
                  }))
                }}
              />
            </label>
            <label>
              Slug
              <Input
                value={draft.slug}
                maxLength={100}
                readOnly={!!existing}
                onChange={(event) => {
                  setSlugEdited(true)
                  patch("slug", event.target.value)
                }}
              />
            </label>
            <label>
              Short description
              <Textarea
                value={draft.shortDescription}
                maxLength={500}
                onChange={(event) =>
                  patch("shortDescription", event.target.value)
                }
              />
            </label>
            <label>
              Full description
              <Textarea
                value={draft.description}
                maxLength={16000}
                onChange={(event) => patch("description", event.target.value)}
              />
            </label>
            <label>
              Technology stack
              <Input
                value={stack}
                placeholder="Next.js, MongoDB"
                onChange={(event) => setStack(event.target.value)}
              />
            </label>
            <label>
              Display order
              <Input
                type="number"
                value={draft.displayOrder}
                onChange={(event) =>
                  patch("displayOrder", event.target.valueAsNumber || 0)
                }
              />
            </label>
          </div>
          <fieldset className="flex flex-wrap gap-3">
            <legend>Categories (first selected is primary)</legend>
            {categories.map((key) => (
              <label key={key} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={draft.categories.includes(key)}
                  onChange={(event) =>
                    patch(
                      "categories",
                      event.target.checked
                        ? [...draft.categories, key]
                        : draft.categories.filter((entry) => entry !== key)
                    )
                  }
                />{" "}
                {projectTypes[key]}
              </label>
            ))}
          </fieldset>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={draft.featured}
              onChange={(event) => patch("featured", event.target.checked)}
            />{" "}
            Featured project
          </label>
          {image && !image.asset && (
            <div className="flex items-center gap-2">
              <Thumbnail src={image.src} />
              <Button
                type="button"
                variant="ghost"
                onClick={() => patch("image", null)}
              >
                Remove bundled cover
              </Button>
            </div>
          )}
          <AdminImageUploader
            purpose="project"
            label="Project cover"
            onUploadingChange={setUploading}
            value={
              image?.asset
                ? {
                    ...image.asset,
                    imageUrl: image.src,
                    width: image.width,
                    height: image.height,
                  }
                : null
            }
            onChange={(value) =>
              patch(
                "image",
                value
                  ? {
                      src: value.imageUrl,
                      width: value.width,
                      height: value.height,
                      alt: image?.alt ?? "",
                      asset: {
                        assetId: value.assetId,
                        mimeType: value.mimeType,
                        fileSize: value.fileSize,
                      },
                    }
                  : null
              )
            }
          />
          {image && (
            <label>
              Cover alt text
              <Input
                value={image.alt}
                maxLength={500}
                onChange={(event) =>
                  patch("image", { ...image, alt: event.target.value })
                }
              />
            </label>
          )}
          <fieldset className="space-y-2">
            <legend>Project links</legend>
            {draft.links.map((link, index) => (
              <div key={index} className="flex flex-wrap items-end gap-2">
                <label className="min-w-28 flex-1">
                  Link {index + 1} label
                  <Input
                    value={link.label}
                    maxLength={60}
                    onChange={(event) =>
                      editLink(index, { label: event.target.value })
                    }
                  />
                </label>
                <label className="min-w-40 flex-1">
                  Link {index + 1} URL
                  <Input
                    type="url"
                    value={link.url}
                    maxLength={2048}
                    onChange={(event) =>
                      editLink(index, { url: event.target.value })
                    }
                  />
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move link ${index + 1} up`}
                  disabled={index === 0}
                  onClick={() => moveLink(index, index - 1)}
                >
                  <ArrowUp size={16} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move link ${index + 1} down`}
                  disabled={index === draft.links.length - 1}
                  onClick={() => moveLink(index, index + 1)}
                >
                  <ArrowDown size={16} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove link ${index + 1}`}
                  onClick={() =>
                    patch(
                      "links",
                      draft.links.filter((_, position) => index !== position)
                    )
                  }
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              disabled={draft.links.length >= 20}
              onClick={() =>
                patch("links", [...draft.links, { label: "", url: "" }])
              }
            >
              Add link
            </Button>
          </fieldset>
        </fieldset>
        {existing && (
          <div className="flex flex-wrap items-center gap-2">
            {statusBadge(existing.status)}
            {statuses
              .filter((status) => status !== existing.status)
              .map((status) => (
                <Button
                  key={status}
                  type="button"
                  variant="outline"
                  disabled={busy || dirty}
                  onClick={() => submit(status)}
                >
                  {status === "published"
                    ? "Publish"
                    : status === "archived"
                      ? "Archive"
                      : "Return to Draft"}
                </Button>
              ))}
            {dirty && (
              <small>Save edits to change the publication status.</small>
            )}
          </div>
        )}
        <div className="admin-actions end">
          <Button
            variant="outline"
            type="button"
            disabled={busy}
            onClick={dismiss}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={busy || uploading}>
            {busy ? "Saving…" : existing ? "Save changes" : "Save draft"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
