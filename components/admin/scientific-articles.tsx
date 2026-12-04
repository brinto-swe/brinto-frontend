"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import {
  Archive,
  Check,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useProjectQuery } from "@/hooks/use-project-query"
import { AdminImageUploader, type UploadedImage } from "./image-uploader"
import { Badge, Button, Confirm, Empty, Heading, Modal, RowActions } from "./ui"
import {
  articleStatuses,
  changeArticleStatus,
  deleteScientificArticle,
  ownerArticleListPath,
  ownerArticlePath,
  readOwnerArticle,
  readOwnerArticleList,
  saveScientificArticle,
  scientificDate,
  scientificSlug,
  ScientificArticleError,
  type ArticleInput,
  type ArticleStatus,
  type OwnerScientificArticle,
} from "@/data/scientific-articles-api"

const labels = { draft: "Draft", published: "Published", archived: "Archived" }
const actions = {
  draft: { name: "Return to draft", icon: RotateCcw },
  published: { name: "Publish", icon: Check },
  archived: { name: "Archive", icon: Archive },
}
const nextStatuses = (current: ArticleStatus) =>
  articleStatuses.filter(
    (status) =>
      status !== current && (current !== "archived" || status === "draft")
  )
function message(cause: unknown) {
  return cause instanceof ScientificArticleError
    ? cause.message
    : "The request could not be completed. Try again."
}

export function ScientificArticlesAdmin({
  find,
  status: initialStatus,
  create,
}: {
  find: string
  status: string
  create: boolean
}) {
  const [q, setQuery] = useState(find.slice(0, 120))
  const [status, setStatus] = useState(initialStatus.toLowerCase())
  const [area, setArea] = useState("")
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState<"new" | OwnerScientificArticle | null>(
    create ? "new" : null
  )
  const [remove, setRemove] = useState<OwnerScientificArticle | null>(null)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const [error, setError] = useState("")
  const list = useProjectQuery(
    ownerArticleListPath(
      q,
      articleStatuses.some((value) => value === status) ? status : "",
      area,
      page
    ),
    readOwnerArticleList,
    180
  )
  const detail = useProjectQuery(
    editor && editor !== "new" ? ownerArticlePath(editor.id) : null,
    readOwnerArticle
  )
  const data = list.data
  const last = data ? Math.max(1, Math.ceil(data.total / data.limit)) : page

  async function mutate(action: () => Promise<unknown>, success: string) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError("")
    try {
      await action()
      setRemove(null)
      if (data?.items.length === 1 && page > 1) setPage(page - 1)
      list.retry()
      toast.success(success)
    } catch (cause) {
      setError(message(cause))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function saved() {
    setEditor(null)
    list.retry()
  }

  return (
    <div className="admin-stack">
      <Heading
        title="Scientific Articles"
        description="Manage research and publications displayed on your portfolio."
      >
        <Button onClick={() => setEditor("new")}>
          <Plus size={16} /> Add article
        </Button>
      </Heading>
      <div className="admin-toolbar">
        <div className="admin-search-field">
          <Search size={16} />
          <Input
            aria-label="Search scientific articles"
            placeholder="Search scientific articles…"
            value={q}
            maxLength={120}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All statuses</option>
          {articleStatuses.map((value) => (
            <option key={value} value={value}>
              {labels[value]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by research area"
          className="max-w-full"
          value={area}
          onChange={(event) => {
            setArea(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All research areas</option>
          {data?.researchAreas.map(({ key, label }) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
          {area && !data?.researchAreas.some(({ key }) => key === area) && (
            <option value={area}>{area}</option>
          )}
        </select>
        {data && (
          <div className="flex flex-wrap gap-2" aria-label="Status counts">
            {articleStatuses.map((value) => (
              <Badge
                key={value}
                tone={value === "published" ? "green" : "neutral"}
              >
                {labels[value]} {data.countsByStatus[value]}
              </Badge>
            ))}
          </div>
        )}
      </div>
      {!remove && error && (
        <p role="alert">
          {error}{" "}
          <Button
            variant="outline"
            onClick={() => {
              setError("")
              list.retry()
            }}
          >
            Refresh list
          </Button>
        </p>
      )}
      <div className="admin-card">
        {list.loading ? (
          <p className="p-4" role="status">
            Loading scientific articles…
          </p>
        ) : list.error ? (
          <div className="p-4" role="alert">
            {message(list.error)}{" "}
            <Button variant="outline" onClick={list.retry}>
              Retry
            </Button>
          </div>
        ) : data?.items.length ? (
          <div
            className="admin-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Scientific articles table"
          >
            <table className="admin-table">
              <thead>
                <tr>
                  {[
                    "Article",
                    "Research area",
                    "Publication date",
                    "Status",
                    "Actions",
                  ].map((label) => (
                    <th scope="col" key={label}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((article) => (
                  <tr key={article.id}>
                    <th scope="row">
                      <strong>{article.title}</strong>
                      <small>{article.publicationName}</small>
                    </th>
                    <td>{article.researchArea.label}</td>
                    <td>{scientificDate(article.publicationDate)}</td>
                    <td>
                      <Badge
                        tone={
                          article.status === "published" ? "green" : "neutral"
                        }
                      >
                        {labels[article.status]}
                      </Badge>
                      {article.featured && <small>Featured</small>}
                    </td>
                    <td>
                      <RowActions
                        label={article.title}
                        actions={[
                          {
                            name: "Edit",
                            icon: Pencil,
                            run: () => setEditor(article),
                          },
                          ...nextStatuses(article.status).map((value) => ({
                            ...actions[value],
                            run: () =>
                              void mutate(
                                () => changeArticleStatus(article, value),
                                `Status changed to ${labels[value].toLowerCase()}.`
                              ),
                          })),
                          {
                            name: "Delete",
                            icon: Trash2,
                            danger: true,
                            run: () => {
                              setError("")
                              setRemove(article)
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
              q || area || status
                ? "No matching articles"
                : "No scientific articles yet"
            }
            detail="Add an article or adjust your filters."
          />
        )}
      </div>
      {(page > 1 || last > 1) && (
        <nav
          className="admin-actions end"
          aria-label="Admin scientific article pages"
        >
          <Button
            variant="outline"
            disabled={list.loading || page === 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <span>
            Page {page}
            {data && ` of ${last}`}
          </span>
          <Button
            variant="outline"
            disabled={list.loading || page >= last}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </nav>
      )}
      {editor === "new" && (
        <ArticleEditor onClose={() => setEditor(null)} onSaved={saved} />
      )}
      {editor &&
        editor !== "new" &&
        (detail.data ? (
          <ArticleEditor
            key={detail.data.id}
            article={detail.data}
            onClose={() => setEditor(null)}
            onSaved={saved}
          />
        ) : (
          <Modal
            open
            wide
            title="Edit scientific article"
            description={editor.title}
            onClose={() => setEditor(null)}
          >
            {detail.error ? (
              <p role="alert">
                {message(detail.error)}{" "}
                <Button variant="outline" onClick={detail.retry}>
                  Retry
                </Button>
              </p>
            ) : (
              <p role="status">Loading article…</p>
            )}
          </Modal>
        ))}
      <Confirm
        open={!!remove}
        title="Delete scientific article?"
        description={`“${remove?.title ?? ""}” will be permanently deleted.`}
        pending={busy}
        error={error}
        onClose={() => {
          setRemove(null)
          setError("")
        }}
        onConfirm={() => {
          if (remove)
            void mutate(
              () => deleteScientificArticle(remove),
              "Scientific article deleted."
            )
        }}
      />
    </div>
  )
}

const blank = {
  title: "",
  slug: "",
  abstract: "",
  description: "",
  publicationName: "",
  publicationDate: "",
  doi: "",
  researchArea: "",
  paperUrl: "",
  pdfUrl: "",
  featured: false,
}
const inputFields = [
  ["publicationName", "Publication / Journal Name", "text", 200, true],
  ["publicationDate", "Publication Date", "date", undefined, true],
  ["doi", "DOI", "text", 300, false],
  ["researchArea", "Research Area", "text", 100, true],
  ["paperUrl", "Paper URL", "url", 2048, true],
  ["pdfUrl", "PDF URL (optional)", "url", 2048, false],
] as const

function ArticleEditor({
  article,
  onClose,
  onSaved,
}: {
  article?: OwnerScientificArticle
  onClose: () => void
  onSaved: () => void
}) {
  const [values, setValues] = useState(
    article
      ? {
          title: article.title,
          slug: article.slug,
          abstract: article.abstract,
          description: article.description,
          publicationName: article.publicationName,
          publicationDate: article.publicationDate,
          doi: article.doi,
          researchArea: article.researchArea.label,
          paperUrl: article.paperUrl,
          pdfUrl: article.pdfUrl,
          featured: article.featured,
        }
      : blank
  )
  const [customSlug, setCustomSlug] = useState(false)
  const [authors, setAuthors] = useState(
    (article?.authors ?? [""]).map((name, key) => ({ name, key }))
  )
  const authorKey = useRef(authors.length)
  const [keywords, setKeywords] = useState(article?.keywords.join(", ") ?? "")
  const [order, setOrder] = useState(String(article?.displayOrder ?? 0))
  const [cover, setCover] = useState<UploadedImage | null>(
    article?.cover ?? null
  )
  const [alt, setAlt] = useState(article?.cover?.altText ?? "")
  const [coverChanged, setCoverChanged] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const [error, setError] = useState("")
  const [validation, setValidation] = useState<Record<string, string>>({})
  useEffect(() => {
    if (!dirty && !uploading) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty, uploading])

  function change<K extends keyof typeof blank>(
    key: K,
    value: (typeof blank)[K]
  ) {
    setValues((previous) => ({ ...previous, [key]: value }))
    setDirty(true)
  }
  function close() {
    if (
      !submitting.current &&
      ((!dirty && !uploading) ||
        window.confirm("Discard unsaved article changes?"))
    )
      onClose()
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (uploading || submitting.current) return
    submitting.current = true
    setBusy(true)
    setError("")
    setValidation({})
    try {
      const { slug, featured, ...fields } = values
      const input: ArticleInput = {
        ...fields,
        authors: authors.map(({ name }) => name),
        keywords: keywords
          .split(",")
          .map((keyword) => keyword.trim())
          .filter(Boolean),
        displayOrder: Number(order),
        ...(article
          ? { featured }
          : { slug: customSlug ? slug : scientificSlug(values.title) }),
        ...(coverChanged && {
          cover: cover ? { assetId: cover.assetId, altText: alt } : null,
        }),
      }
      await saveScientificArticle(input, article)
      toast.success(
        article
          ? "Scientific article saved."
          : "Scientific article draft created."
      )
      onSaved()
    } catch (cause) {
      setError(message(cause))
      if (cause instanceof ScientificArticleError) setValidation(cause.fields)
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  const feedback = (key: string) =>
    validation[key] && (
      <small className="admin-delete" id={`scientific-error-${key}`}>
        {validation[key]}
      </small>
    )
  const validity = (key: string) =>
    validation[key]
      ? { "aria-invalid": true, "aria-describedby": `scientific-error-${key}` }
      : {}

  return (
    <Modal
      open
      wide
      title={article ? "Edit scientific article" : "Add scientific article"}
      description={
        article
          ? "Update article details. Use the list actions to change publication status."
          : "New articles start as unfeatured drafts."
      }
      onClose={close}
    >
      <form className="admin-stack" onSubmit={submit}>
        <fieldset className="admin-fields min-w-0" disabled={busy}>
          <label className="admin-field">
            Article Title
            <Input
              required
              maxLength={180}
              value={values.title}
              {...validity("title")}
              onChange={(event) => change("title", event.target.value)}
            />
            {feedback("title")}
          </label>
          <label className="admin-field">
            Slug
            <Input
              required
              readOnly={!!article}
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              maxLength={100}
              value={
                article || customSlug
                  ? values.slug
                  : scientificSlug(values.title)
              }
              {...validity("slug")}
              onChange={(event) => {
                setCustomSlug(true)
                change("slug", event.target.value)
              }}
            />
            <small>
              {article
                ? "The public slug is fixed after creation."
                : "Generated from the title. You can edit it before saving."}
            </small>
            {feedback("slug")}
          </label>
          <label className="admin-field wide">
            Abstract / Short Description
            <Textarea
              required
              rows={3}
              maxLength={1200}
              value={values.abstract}
              {...validity("abstract")}
              onChange={(event) => change("abstract", event.target.value)}
            />
            {feedback("abstract")}
          </label>
          <label className="admin-field wide">
            Full Description
            <Textarea
              required
              rows={5}
              maxLength={16000}
              value={values.description}
              {...validity("description")}
              onChange={(event) => change("description", event.target.value)}
            />
            {feedback("description")}
          </label>
          {inputFields.map(([key, label, type, maxLength, required]) => (
            <label key={key} className="admin-field">
              {label}
              <Input
                type={type}
                maxLength={maxLength}
                required={required}
                value={values[key]}
                {...validity(key)}
                onChange={(event) => change(key, event.target.value)}
              />
              {feedback(key)}
            </label>
          ))}
          <fieldset className="admin-field wide min-w-0">
            <legend>Authors</legend>
            {authors.map(({ name, key }, index) => (
              <div key={key} className="flex min-w-0 items-center gap-2">
                <Input
                  className="min-w-0"
                  required
                  maxLength={120}
                  aria-label={`Author ${index + 1}`}
                  value={name}
                  {...validity("authors")}
                  onChange={(event) => {
                    const name = event.target.value
                    setAuthors((previous) =>
                      previous.map((author) =>
                        author.key === key ? { ...author, name } : author
                      )
                    )
                    setDirty(true)
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={authors.length === 1}
                  aria-label={`Remove author ${index + 1}`}
                  onClick={() => {
                    setAuthors((previous) =>
                      previous.filter((author) => author.key !== key)
                    )
                    setDirty(true)
                  }}
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              disabled={authors.length >= 40}
              onClick={() => {
                const key = authorKey.current++
                setAuthors((previous) => [...previous, { key, name: "" }])
                setDirty(true)
              }}
            >
              Add author
            </Button>
            {feedback("authors")}
          </fieldset>
          <label className="admin-field wide">
            Keywords
            <Input
              value={keywords}
              maxLength={2928}
              placeholder="Separate keywords with commas"
              {...validity("keywords")}
              onChange={(event) => {
                setKeywords(event.target.value)
                setDirty(true)
              }}
            />
            {feedback("keywords")}
          </label>
          <div className="admin-field wide">
            <AdminImageUploader
              purpose="scientific-article-cover"
              label="Cover Image (optional)"
              value={cover}
              onUploadingChange={setUploading}
              onChange={(value) => {
                setCover(value)
                setCoverChanged(true)
                setDirty(true)
                if (!value) setAlt("")
              }}
            />
            {feedback("cover")}
            {cover && (
              <label className="admin-field">
                Cover alt text
                <Input
                  maxLength={180}
                  value={alt}
                  onChange={(event) => {
                    setAlt(event.target.value)
                    setCoverChanged(true)
                    setDirty(true)
                  }}
                />
              </label>
            )}
          </div>
          <label className="admin-field">
            Display Order
            <Input
              type="number"
              min={-1000000}
              max={1000000}
              required
              value={order}
              {...validity("displayOrder")}
              onChange={(event) => {
                setOrder(event.target.value)
                setDirty(true)
              }}
            />
            {feedback("displayOrder")}
          </label>
          <div className="admin-field">
            <p>
              Status{" "}
              <Badge tone="neutral">{labels[article?.status ?? "draft"]}</Badge>
            </p>
            <label>
              <input
                type="checkbox"
                disabled={!article}
                checked={values.featured}
                onChange={(event) => change("featured", event.target.checked)}
              />{" "}
              Featured
            </label>
          </div>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <div className="admin-actions end">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={close}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={busy || uploading || (!!article && !dirty)}
          >
            {busy ? "Saving…" : article ? "Save changes" : "Create draft"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
