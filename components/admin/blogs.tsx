"use client"

import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { ArticleContent } from "@/components/blog/article-content"
import { blogBengali } from "@/lib/blog-font"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import { formatDate, type BlogTranslation } from "./data"
import { categories, type Category } from "@/data/blog/schema"
import { blogAuthor } from "@/data/blog/copy"
import {
  adminPostsPath,
  adminPostPath,
  readAdminPosts,
  readAdminPost,
  saveAdminPost,
  setAdminPostStatus,
  deleteAdminPost,
  AdminBlogError,
  postStatuses,
  statusLabel,
  type AdminPost,
  type AdminPostCard,
  type FeaturedImage,
  type PostEdits,
  type PostStatus,
} from "./admin-blog-api"
import { useAdminBlogQuery } from "./use-admin-blog-query"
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
import { StructuredEditor } from "./blog-structured-editor"
import { AdminImageUploader } from "./image-uploader"

const pageSize = 5
const statusBadge = (status: PostStatus) => (
  <Badge
    tone={
      status === "published"
        ? "green"
        : status === "draft"
          ? "amber"
          : "neutral"
    }
  >
    {statusLabel[status]}
  </Badge>
)
const titleOf = (blog: AdminPostCard) =>
  blog.title.en || blog.title.bn || "Untitled draft"
const categoryOptions = Object.entries(categories) as [
  Category,
  (typeof categories)[Category],
][]

function BlogFailure({
  error,
  retry,
}: {
  error: AdminBlogError
  retry?: () => void
}) {
  return (
    <div className="admin-stack" role="alert">
      <p>{error.message}</p>
      {Object.keys(error.fields).length > 0 && (
        <ul className="list-disc ps-5">
          {Object.entries(error.fields).map(([field, message]) => (
            <li key={field}>
              <strong>{field}</strong> — {message}
            </li>
          ))}
        </ul>
      )}
      <div className="admin-actions">
        {error.status === 401 ? (
          <Link href="/login" className={buttonVariants()}>
            Sign in
          </Link>
        ) : (
          retry &&
          error.status !== 403 && (
            <Button variant="outline" onClick={retry}>
              Try again
            </Button>
          )
        )}
      </div>
    </div>
  )
}

export function Blogs({ status: initialStatus }: { status: string }) {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("")
  const normalizedStatus = initialStatus.toLowerCase()
  const [status, setStatus] = useState(
    postStatuses.includes(normalizedStatus as PostStatus)
      ? normalizedStatus
      : ""
  )
  const [page, setPage] = useState(1)
  const [preview, setPreview] = useState<string | null>(null)
  const [remove, setRemove] = useState<AdminPostCard | null>(null)
  const [deleteError, setDeleteError] = useState("")
  const [deleting, setDeleting] = useState(false)
  const deletion = useRef(false)
  const [language, setLanguage] = useState<"en" | "bn">("en")
  const list = useAdminBlogQuery(
    adminPostsPath({ query, category, status, page }),
    readAdminPosts,
    query ? 200 : 0
  )
  const details = useAdminBlogQuery(
    preview ? adminPostPath(preview) : null,
    readAdminPost
  )
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const first = (page - 1) * pageSize

  async function confirmDelete() {
    if (!remove || deletion.current) return
    deletion.current = true
    setDeleting(true)
    setDeleteError("")
    try {
      await deleteAdminPost(remove.id)
      setRemove(null)
      toast.success("Article deleted")
      if (rows.length === 1 && page > 1) setPage(page - 1)
      else list.retry()
    } catch (error) {
      setDeleteError(
        error instanceof AdminBlogError
          ? error.message
          : "The article could not be deleted."
      )
      if (error instanceof AdminBlogError && error.status === 404) list.retry()
    } finally {
      deletion.current = false
      setDeleting(false)
    }
  }

  return (
    <div className="admin-stack">
      <Heading
        title="Blogs"
        description="Manage bilingual articles, drafts, and publication status."
      >
        <Link href="/admin/blogs/new" className={buttonVariants()}>
          <Plus size={17} /> Create blog
        </Link>
      </Heading>
      <div className="admin-toolbar">
        <div className="admin-search-field">
          <Search size={16} />
          <Input
            aria-label="Search articles"
            placeholder="Search articles…"
            maxLength={200}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          aria-label="Filter articles by category"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All categories</option>
          {categoryOptions.map(([key, label]) => (
            <option key={key} value={key}>
              {label.en}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter articles by status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All statuses</option>
          {postStatuses.map((value) => (
            <option key={value} value={value}>
              {statusLabel[value]}
            </option>
          ))}
        </select>
      </div>
      {list.data && (
        <p role="status" aria-label="Status counts">
          {postStatuses
            .map(
              (item) =>
                statusLabel[item] + " " + list.data?.countsByStatus[item]
            )
            .join(" · ")}
        </p>
      )}
      <div className="admin-card">
        {list.loading ? (
          <p role="status" className="p-4">
            Loading articles…
          </p>
        ) : list.error ? (
          <div className="p-4">
            <BlogFailure error={list.error} retry={list.retry} />
          </div>
        ) : rows.length ? (
          <>
            <div
              className="admin-table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Articles table"
            >
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Article</th>
                    <th scope="col">Category</th>
                    <th scope="col">Author</th>
                    <th scope="col">Publication date</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((blog) => (
                    <tr key={blog.id}>
                      <th scope="row">
                        <span className="admin-name">
                          <BlogCover image={blog.featuredImage} />
                          <span>
                            {blog.title.en || "Untitled draft"}
                            {blog.title.bn && (
                              <small lang="bn">{blog.title.bn}</small>
                            )}
                          </span>
                        </span>
                      </th>
                      <td>
                        {blog.categories
                          .map((key) => categories[key].en)
                          .join(", ") || "—"}
                      </td>
                      <td>{blog.author.en || blog.author.bn || "—"}</td>
                      <td>{formatDate(blog.publishedAt ?? "")}</td>
                      <td>{statusBadge(blog.status)}</td>
                      <td>
                        <RowActions
                          label={titleOf(blog)}
                          actions={[
                            {
                              name: "Preview",
                              icon: Eye,
                              run: () => {
                                setLanguage("en")
                                setPreview(blog.id)
                              },
                            },
                            {
                              name: "Edit",
                              icon: Pencil,
                              run: () =>
                                router.push(`/admin/blogs/${blog.id}/edit`),
                            },
                            {
                              name: "Delete",
                              icon: Trash2,
                              danger: true,
                              run: () => {
                                setDeleteError("")
                                setRemove(blog)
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
            <div className="admin-pagination">
              <span>
                Showing {first + 1}–{Math.min(first + pageSize, total)} of{" "}
                {total}
              </span>
              <div className="admin-actions">
                <Button
                  aria-label="Previous page"
                  variant="outline"
                  size="icon-sm"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ArrowLeft size={15} />
                </Button>
                <span>
                  {page} / {pages}
                </span>
                <Button
                  aria-label="Next page"
                  variant="outline"
                  size="icon-sm"
                  disabled={page === pages}
                  onClick={() => setPage(page + 1)}
                >
                  <ArrowRight size={15} />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <Empty
            title={
              query || category || status
                ? "No matching articles"
                : "No articles yet"
            }
            detail={
              query || category || status
                ? "Try another search or filter."
                : "Create your first blog post to get started."
            }
          />
        )}
      </div>
      <Modal
        wide
        title="Article preview"
        description="Preview the selected language."
        open={!!preview}
        onClose={() => setPreview(null)}
      >
        <LanguageTabs language={language} onChange={setLanguage} />
        {details.loading && <p role="status">Loading article…</p>}
        {details.error && (
          <BlogFailure error={details.error} retry={details.retry} />
        )}
        {details.data && (
          <ArticlePreview blog={details.data.item} language={language} />
        )}
      </Modal>
      <Confirm
        title="Delete article?"
        description={
          "“" +
          (remove ? titleOf(remove) : "") +
          "” and both translations will be permanently deleted."
        }
        open={!!remove}
        onClose={() => setRemove(null)}
        onConfirm={confirmDelete}
        confirmLabel={deleting ? "Deleting…" : "Delete"}
        pending={deleting}
        error={deleteError}
      />
    </div>
  )
}

const translations: Field[] = [
  { key: "title", label: "Headline", wide: true },
  { key: "excerpt", label: "Excerpt", type: "textarea", wide: true },
  { key: "tags", label: "Tags", wide: true, placeholder: "AI, Research" },
  { key: "author", label: "Author", wide: true },
]
type Draft = PostEdits & { slug: string; date: string }
const emptyDraft: Draft = {
  slug: "",
  date: "",
  title: { en: "", bn: "" },
  excerpt: { en: "", bn: "" },
  author: blogAuthor,
  tags: { en: [], bn: [] },
  categories: [],
  featuredImage: null,
  content: { en: [], bn: [] },
}

function draftFor(post: AdminPost | null): Draft {
  if (!post) return emptyDraft
  const {
    slug,
    publishedAt,
    title,
    excerpt,
    author,
    tags,
    categories,
    featuredImage,
    content,
  } = post
  return {
    slug,
    date: publishedAt?.slice(0, 10) ?? "",
    title,
    excerpt,
    author,
    tags,
    categories,
    featuredImage,
    content,
  }
}

function LanguageTabs({
  language,
  onChange,
}: {
  language: "en" | "bn"
  onChange: (language: "en" | "bn") => void
}) {
  return (
    <Tabs
      value={language}
      onValueChange={(value) => onChange(value === "bn" ? "bn" : "en")}
      aria-label="Article language"
    >
      <TabsList>
        <TabsTrigger value="en">English</TabsTrigger>
        <TabsTrigger value="bn" lang="bn">
          বাংলা
        </TabsTrigger>
      </TabsList>
    </Tabs>
  )
}

export function Editor({ id }: { id?: string }) {
  const details = useAdminBlogQuery(
    id ? adminPostPath(id) : null,
    readAdminPost
  )
  if (!id) return <BlogEditor initial={null} />
  if (details.loading) return <p role="status">Loading article editor…</p>
  if (details.error)
    return (
      <div className="admin-card p-4">
        <BlogFailure error={details.error} retry={details.retry} />
        <Link href="/admin/blogs" className="admin-back mt-3">
          Back to blogs
        </Link>
      </div>
    )
  return details.data ? (
    <BlogEditor key={id} initial={details.data.item} reload={details.retry} />
  ) : null
}

function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }
    const checkLink = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return
      const link =
        event.target instanceof Element ? event.target.closest("a[href]") : null
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self")
      )
        return
      const url = new URL(link.href)
      if (
        url.origin !== location.origin ||
        (url.pathname === location.pathname && url.search === location.search)
      )
        return
      if (!window.confirm("Leave without saving your Blog changes?")) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    window.addEventListener("beforeunload", unload)
    document.addEventListener("click", checkLink, true)
    return () => {
      window.removeEventListener("beforeunload", unload)
      document.removeEventListener("click", checkLink, true)
    }
  }, [dirty])
}

function BlogEditor({
  initial,
  reload,
}: {
  initial: AdminPost | null
  reload?: () => void
}) {
  const router = useRouter()
  const [saved, setSaved] = useState(initial)
  const [blog, setDraft] = useState(() => draftFor(initial))
  const [language, setLanguage] = useState<"en" | "bn">("en")
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<AdminBlogError | null>(null)
  const [progress, setProgress] = useState("")
  const inFlight = useRef(false)
  const uploads = useRef(new Set<string>())
  useUnsavedWarning(
    saving || JSON.stringify(blog) !== JSON.stringify(draftFor(saved))
  )

  function updateTranslation(
    locale: "en" | "bn",
    update: (value: BlogTranslation) => BlogTranslation
  ) {
    setDraft((current) => {
      const translation = update({
        title: current.title[locale],
        excerpt: current.excerpt[locale],
        tags: current.tags[locale],
        content: current.content[locale],
      })
      return {
        ...current,
        title: { ...current.title, [locale]: translation.title },
        excerpt: { ...current.excerpt, [locale]: translation.excerpt },
        tags: { ...current.tags, [locale]: translation.tags },
        content: { ...current.content, [locale]: translation.content },
      }
    })
  }

  async function save(status: PostStatus) {
    if (inFlight.current) return
    if (uploads.current.size) {
      toast.error("Wait for the image upload to finish before saving.")
      return
    }
    inFlight.current = true
    setSaving(true)
    setError(null)
    setProgress("")
    const { slug, date, ...rest } = blog
    const cleanTags = (value: string[]) =>
      value.map((tag) => tag.trim()).filter(Boolean)
    const edits: PostEdits = {
      ...rest,
      tags: { en: cleanTags(rest.tags.en), bn: cleanTags(rest.tags.bn) },
    }
    let current = saved
    let completed = ""
    try {
      if (current?.status === "published" && status !== "published") {
        current = await setAdminPostStatus(current.id, status)
        setSaved(current)
        completed =
          "The article status changed. The remaining edits have not been confirmed."
      }
      current = await saveAdminPost(current?.id, slug, edits)
      setSaved(current)
      const newDate =
        date && date !== current.publishedAt?.slice(0, 10) ? date : undefined
      if (current.status !== status || (status === "published" && newDate)) {
        completed =
          "Article content was saved. The requested publication change did not complete."
        current = await setAdminPostStatus(current.id, status, newDate)
        setSaved(current)
      }
      toast.success(
        status === "published"
          ? "Article published"
          : status === "archived"
            ? "Article archived"
            : "Draft saved"
      )
      router.push("/admin/blogs")
    } catch (failure) {
      const problem =
        failure instanceof AdminBlogError ? failure : new AdminBlogError(0)
      setError(problem)
      setProgress(completed)
      const field = Object.keys(problem.fields)[0]
      const locale = field?.match(/\.(en|bn)(?:\.|$)/)?.[1]
      if (locale === "en" || locale === "bn") setLanguage(locale)
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }

  function trackUpload(key: string, uploading: boolean) {
    if (uploading) uploads.current.add(key)
    else uploads.current.delete(key)
  }

  return (
    <div className="admin-stack">
      <Link href="/admin/blogs" className="admin-back">
        <ArrowLeft size={16} /> Back to blogs
      </Link>
      <Heading
        title={saved ? "Edit blog post" : "Create blog post"}
        description="English and Bangla share one article and publication status."
      >
        <div className="admin-actions">
          <Button
            variant="outline"
            disabled={saving}
            onClick={() => setPreview(true)}
          >
            <Eye size={17} /> Preview
          </Button>
          <Button
            variant="outline"
            disabled={saving}
            onClick={() => save("draft")}
          >
            {saved?.status === "archived" ? "Return to draft" : "Save draft"}
          </Button>
          <Button disabled={saving} onClick={() => save("published")}>
            Publish
          </Button>
          {saved && (
            <Button
              variant="outline"
              disabled={saving}
              onClick={() => save("archived")}
            >
              {saved.status === "archived"
                ? "Save as archived"
                : "Archive article"}
            </Button>
          )}
        </div>
      </Heading>
      {saving && <p role="status">Saving article…</p>}
      {progress && <p role="status">{progress}</p>}
      {error && (
        <div className="admin-card p-4">
          <BlogFailure error={error} />
          {error.status === 409 && reload && (
            <Button
              variant="outline"
              onClick={() => {
                if (
                  window.confirm(
                    "Reload the saved version and discard these edits?"
                  )
                )
                  reload()
              }}
            >
              Reload saved version
            </Button>
          )}
        </div>
      )}
      <fieldset className="admin-editor-grid min-w-0" disabled={saving}>
        <section className="admin-card admin-form-card">
          <div className="admin-card-heading">
            <div>
              <h2>Article content</h2>
              <p>Select text within a block to apply formatting.</p>
            </div>
          </div>
          <LanguageTabs language={language} onChange={setLanguage} />
          {(["en", "bn"] as const).map((locale) => {
            const translation = {
              title: blog.title[locale],
              excerpt: blog.excerpt[locale],
              tags: blog.tags[locale],
              content: blog.content[locale],
            }
            return (
              <div key={locale} hidden={locale !== language}>
                <div className="admin-language-content" lang={locale}>
                  <Fields
                    fields={translations}
                    values={{
                      title: translation.title,
                      excerpt: translation.excerpt,
                      tags: translation.tags.join(","),
                      author: blog.author[locale],
                    }}
                    onChange={(key, value) => {
                      if (key === "author")
                        setDraft((current) => ({
                          ...current,
                          author: { ...current.author, [locale]: value },
                        }))
                      else
                        updateTranslation(locale, (current) => ({
                          ...current,
                          [key]: key === "tags" ? value.split(",") : value,
                        }))
                    }}
                  />
                  <StructuredEditor
                    translation={translation}
                    onChange={(update) => updateTranslation(locale, update)}
                    onUploadingChange={(key, uploading) =>
                      trackUpload(locale + ":" + key, uploading)
                    }
                  />
                </div>
              </div>
            )
          })}
        </section>
        <section className="admin-card admin-form-card admin-editor-settings">
          <div className="admin-card-heading">
            <div>
              <h2>Article settings</h2>
              <p>Shared across both translations</p>
            </div>
          </div>
          <div className="space-y-3">
            <label className="block">
              Slug
              <Input
                value={blog.slug}
                readOnly={!!saved}
                maxLength={100}
                placeholder="my-article"
                onChange={(event) =>
                  setDraft({ ...blog, slug: event.target.value })
                }
              />
            </label>
            <label className="block">
              Publication date
              <Input
                type="date"
                value={blog.date}
                onChange={(event) =>
                  setDraft({ ...blog, date: event.target.value })
                }
              />
            </label>
            <p>Status {statusBadge(saved?.status ?? "draft")}</p>
            <fieldset className="space-y-2">
              <legend>Categories (first is primary)</legend>
              {blog.categories.map((key, index) => (
                <div key={key} className="flex flex-wrap items-center gap-2">
                  <span>
                    {index + 1}. {categories[key].en}
                  </span>
                  {index > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setDraft({
                          ...blog,
                          categories: [
                            key,
                            ...blog.categories.filter((entry) => entry !== key),
                          ],
                        })
                      }
                    >
                      Make primary
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setDraft({
                        ...blog,
                        categories: blog.categories.filter(
                          (entry) => entry !== key
                        ),
                      })
                    }
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <select
                aria-label="Add category"
                value=""
                onChange={(event) => {
                  const key = event.target.value as Category
                  if (key && !blog.categories.includes(key))
                    setDraft({ ...blog, categories: [...blog.categories, key] })
                }}
              >
                <option value="">Add category</option>
                {categoryOptions
                  .filter(([key]) => !blog.categories.includes(key))
                  .map(([key, label]) => (
                    <option key={key} value={key}>
                      {label.en}
                    </option>
                  ))}
              </select>
            </fieldset>
            {blog.featuredImage &&
              (blog.featuredImage.kind === "sprite" ||
                !blog.featuredImage.asset) && (
                <BlogCover image={blog.featuredImage} />
              )}
            <label className="block">
              Cover sprite
              <select
                className="ms-2"
                value={
                  blog.featuredImage?.kind === "sprite"
                    ? blog.featuredImage.tile
                    : ""
                }
                onChange={(event) =>
                  setDraft({
                    ...blog,
                    featuredImage:
                      event.target.value === ""
                        ? null
                        : { kind: "sprite", tile: Number(event.target.value) },
                  })
                }
              >
                <option value="">No sprite</option>
                {[0, 1, 2, 3, 4, 5].map((tile) => (
                  <option key={tile} value={tile}>
                    Cover {tile + 1}
                  </option>
                ))}
              </select>
            </label>
            {blog.featuredImage?.kind === "image" &&
              !blog.featuredImage.asset && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setDraft({ ...blog, featuredImage: null })}
                >
                  Remove existing cover
                </Button>
              )}
            <AdminImageUploader
              purpose="blog-cover"
              label="Cover image"
              onUploadingChange={(uploading) => trackUpload("cover", uploading)}
              value={
                blog.featuredImage?.kind === "image" && blog.featuredImage.asset
                  ? {
                      ...blog.featuredImage.asset,
                      imageUrl: blog.featuredImage.src,
                      width: blog.featuredImage.width,
                      height: blog.featuredImage.height,
                    }
                  : null
              }
              onChange={(image) =>
                setDraft((current) => ({
                  ...current,
                  featuredImage: image
                    ? {
                        kind: "image",
                        src: image.imageUrl,
                        width: image.width,
                        height: image.height,
                        alt:
                          current.featuredImage?.kind === "image"
                            ? current.featuredImage.alt
                            : { en: "", bn: "" },
                        asset: {
                          assetId: image.assetId,
                          mimeType: image.mimeType,
                          fileSize: image.fileSize,
                        },
                      }
                    : null,
                }))
              }
            />
            {blog.featuredImage?.kind === "image" &&
              (["en", "bn"] as const).map((locale) => (
                <label key={locale} className="block">
                  {locale === "en" ? "English" : "Bangla"} cover alt text
                  <Input
                    value={
                      blog.featuredImage?.kind === "image"
                        ? blog.featuredImage.alt[locale]
                        : ""
                    }
                    maxLength={500}
                    onChange={(event) => {
                      const value = event.target.value
                      setDraft((current) =>
                        current.featuredImage?.kind === "image"
                          ? {
                              ...current,
                              featuredImage: {
                                ...current.featuredImage,
                                alt: {
                                  ...current.featuredImage.alt,
                                  [locale]: value,
                                },
                              },
                            }
                          : current
                      )
                    }}
                  />
                </label>
              ))}
          </div>
        </section>
      </fieldset>
      <Modal
        wide
        title="Article preview"
        description="Preview the active translation before saving."
        open={preview}
        onClose={() => setPreview(false)}
      >
        <LanguageTabs language={language} onChange={setLanguage} />
        <ArticlePreview
          blog={{ ...blog, status: saved?.status ?? "draft" }}
          language={language}
        />
      </Modal>
    </div>
  )
}

function BlogCover({ image }: { image: FeaturedImage | null }) {
  if (image?.kind !== "sprite") return <Thumbnail src={image?.src} />
  const tile = image.tile
  return (
    <span
      className="admin-thumbnail admin-blog-sprite"
      aria-label="Bundled cover"
      role="img"
      style={{
        backgroundPosition:
          (tile % 3) * 50 + "% " + (tile < 3 ? "12.5%" : "87.5%"),
      }}
    />
  )
}

function ArticlePreview({
  blog,
  language,
}: {
  blog: Pick<
    AdminPost,
    "title" | "excerpt" | "content" | "categories" | "featuredImage" | "status"
  >
  language: "en" | "bn"
}) {
  const title = blog.title[language]
  const excerpt = blog.excerpt[language]
  const content = blog.content[language]
  const blocks = content.filter(
    (block) =>
      block.kind !== "image" ||
      (block.src && block.width > 0 && block.height > 0)
  )
  return (
    <article
      className={`admin-article-preview ${blogBengali.variable}`}
      lang={language}
    >
      {blog.featuredImage && <BlogCover image={blog.featuredImage} />}
      <div>
        {statusBadge(blog.status)}{" "}
        {blog.categories[0] && (
          <Badge>{categories[blog.categories[0]][language]}</Badge>
        )}
      </div>
      <h2 className="admin-blog-preview-title">{title || "Untitled draft"}</h2>
      {excerpt && <p className="admin-excerpt">{excerpt}</p>}
      <div className="blog-prose" lang={language}>
        {blocks.length ? (
          <ArticleContent blocks={blocks} />
        ) : (
          <p>No article content in this language yet.</p>
        )}
      </div>
    </article>
  )
}
