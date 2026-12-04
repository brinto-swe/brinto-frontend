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
import {
  deleteExperience,
  experienceDetailPath,
  experienceListPath,
  experienceStatuses,
  ExperienceRequestError,
  formatExperienceMonth,
  readExperienceList,
  readOwnerExperience,
  saveExperience,
  setExperienceStatus,
  type ExperienceFields,
  type ExperienceStatus,
  type OwnerExperience,
} from "@/data/experience-api"
import { Badge, Button, Confirm, Empty, Heading, Modal, RowActions } from "./ui"

const blank: ExperienceFields = {
  company: "",
  position: "",
  employmentType: "",
  location: "",
  startDate: "",
  endDate: null,
  current: false,
  description: "",
  technologies: [],
  displayOrder: 0,
}
const labels = { draft: "Draft", published: "Published", archived: "Archived" }
const nextStatuses = (status: ExperienceStatus) =>
  experienceStatuses.filter(
    (candidate) =>
      candidate !== status && (status !== "archived" || candidate === "draft")
  )
const statusActions = {
  draft: { name: "Return to draft", icon: RotateCcw },
  published: { name: "Publish", icon: Check },
  archived: { name: "Archive", icon: Archive },
}

function errorMessage(error: unknown) {
  return error instanceof ExperienceRequestError
    ? error.message
    : "The request could not be completed. Try again."
}

export function ExperienceAdmin({
  find,
  status: initialStatus,
  create,
}: {
  find: string
  status: string
  create: boolean
}) {
  const [q, setQuery] = useState(find.slice(0, 100))
  const [status, setStatus] = useState(
    experienceStatuses.find((value) => value === initialStatus.toLowerCase()) ??
      ""
  )
  const [type, setType] = useState("")
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState<"new" | OwnerExperience | null>(
    create ? "new" : null
  )
  const [remove, setRemove] = useState<OwnerExperience | null>(null)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const [error, setError] = useState("")
  const list = useProjectQuery(
    experienceListPath(q, status, type, page),
    readExperienceList,
    180
  )
  const detail = useProjectQuery(
    editor && editor !== "new" ? experienceDetailPath(editor.id) : null,
    readOwnerExperience
  )
  const data = list.data
  const last = Math.max(1, Math.ceil((data?.total ?? 0) / (data?.limit ?? 12)))

  async function mutate(action: () => Promise<unknown>, success: string) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError("")
    try {
      await action()
      setRemove(null)
      if (remove && data?.items.length === 1 && page > 1) setPage(page - 1)
      list.retry()
      toast.success(success)
    } catch (cause) {
      setError(errorMessage(cause))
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
        title="Experience"
        description="Manage the roles shown on your portfolio timeline."
      >
        <Button onClick={() => setEditor("new")}>
          <Plus size={16} /> Add Experience
        </Button>
      </Heading>
      <div className="admin-toolbar">
        <div className="admin-search-field">
          <Search size={16} />
          <Input
            aria-label="Search experience"
            placeholder="Search experience…"
            maxLength={100}
            value={q}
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
            const value = event.target.value
            setStatus(experienceStatuses.find((item) => item === value) ?? "")
            setPage(1)
          }}
        >
          <option value="">All statuses</option>
          {experienceStatuses.map((value) => (
            <option key={value} value={value}>
              {labels[value]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by employment type"
          value={type}
          onChange={(event) => {
            setType(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All employment types</option>
          {[
            ...new Set([
              ...(data?.employmentTypes ?? []),
              ...(type ? [type] : []),
            ]),
          ].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
        {data && (
          <div className="flex flex-wrap gap-2" aria-label="Status counts">
            {experienceStatuses.map((value) => (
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
            Loading experience…
          </p>
        ) : list.error ? (
          <div className="p-4" role="alert">
            Experience is unavailable.{" "}
            <Button variant="outline" onClick={list.retry}>
              Retry
            </Button>
          </div>
        ) : data?.items.length ? (
          <div
            className="admin-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Experience table"
          >
            <table className="admin-table">
              <thead>
                <tr>
                  {[
                    "Position",
                    "Employment type",
                    "Dates",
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
                {data.items.map((entry) => (
                  <tr key={entry.id}>
                    <th scope="row">
                      <strong>{entry.position}</strong>
                      <small>{entry.company}</small>
                    </th>
                    <td>{entry.employmentType}</td>
                    <td>
                      {formatExperienceMonth(entry.startDate)}
                      {entry.current
                        ? " – Present"
                        : entry.endDate
                          ? ` – ${formatExperienceMonth(entry.endDate)}`
                          : ""}
                    </td>
                    <td>
                      <Badge
                        tone={
                          entry.status === "published" ? "green" : "neutral"
                        }
                      >
                        {labels[entry.status]}
                      </Badge>
                    </td>
                    <td>
                      <RowActions
                        label={entry.position}
                        actions={[
                          {
                            name: "Edit",
                            icon: Pencil,
                            run: () => setEditor(entry),
                          },
                          ...nextStatuses(entry.status).map((next) => ({
                            ...statusActions[next],
                            run: () =>
                              void mutate(
                                () => setExperienceStatus(entry, next),
                                `Status changed to ${labels[next].toLowerCase()}.`
                              ),
                          })),
                          {
                            name: "Delete",
                            icon: Trash2,
                            danger: true,
                            run: () => {
                              setError("")
                              setRemove(entry)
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
              q || type || status ? "No matching roles" : "No experience yet"
            }
            detail="Add a role or adjust the filters."
          />
        )}
      </div>
      {(page > 1 || last > 1) && (
        <nav aria-label="Experience pages" className="admin-actions end">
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
        <ExperienceEditor onClose={() => setEditor(null)} onSaved={saved} />
      )}
      {editor &&
        editor !== "new" &&
        (detail.data ? (
          <ExperienceEditor
            key={detail.data.id}
            entry={detail.data}
            onClose={() => setEditor(null)}
            onSaved={saved}
          />
        ) : (
          <Modal
            title="Edit experience"
            description={editor.position}
            open
            onClose={() => setEditor(null)}
          >
            {detail.error ? (
              <p role="alert">
                {errorMessage(detail.error)}{" "}
                <Button variant="outline" onClick={detail.retry}>
                  Retry
                </Button>
              </p>
            ) : (
              <p role="status">Loading role…</p>
            )}
          </Modal>
        ))}
      <Confirm
        open={!!remove}
        title="Delete experience?"
        description={`“${remove?.position ?? ""}” will be permanently deleted.`}
        onClose={() => {
          setRemove(null)
          setError("")
        }}
        pending={busy}
        error={error}
        onConfirm={() => {
          if (remove)
            void mutate(() => deleteExperience(remove), "Experience deleted.")
        }}
      />
    </div>
  )
}

const textFields = [
  ["company", "Company / Organization", 120],
  ["position", "Position / Job Title", 120],
  ["employmentType", "Employment Type", 60],
  ["location", "Location", 120],
] as const

function ExperienceEditor({
  entry,
  onClose,
  onSaved,
}: {
  entry?: OwnerExperience
  onClose: () => void
  onSaved: () => void
}) {
  const [fields, setFields] = useState<ExperienceFields>(
    entry
      ? {
          company: entry.company,
          position: entry.position,
          employmentType: entry.employmentType,
          location: entry.location,
          startDate: entry.startDate,
          endDate: entry.endDate,
          current: entry.current,
          description: entry.description,
          technologies: entry.technologies,
          displayOrder: entry.displayOrder,
        }
      : blank
  )
  const [technologies, setTechnologies] = useState(
    fields.technologies.join(", ")
  )
  const [displayOrder, setDisplayOrder] = useState(String(fields.displayOrder))
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [nextStatus, setNextStatus] = useState<ExperienceStatus | "">("")
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  function change<K extends keyof ExperienceFields>(
    key: K,
    value: ExperienceFields[K]
  ) {
    setFields((previous) => ({
      ...previous,
      [key]: value,
      ...(key === "current" && value === true && { endDate: null }),
    }))
    setDirty(true)
  }

  function close() {
    if (
      !pending.current &&
      (!dirty || window.confirm("Discard unsaved experience changes?"))
    )
      onClose()
  }

  async function run(action: () => Promise<unknown>, success: string) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError("")
    setFieldErrors({})
    try {
      await action()
      toast.success(success)
      onSaved()
    } catch (cause) {
      setError(errorMessage(cause))
      if (cause instanceof ExperienceRequestError) setFieldErrors(cause.fields)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = technologies
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
    void run(
      () =>
        saveExperience(
          {
            ...fields,
            technologies: values,
            displayOrder: Number(displayOrder),
            endDate: fields.current ? null : fields.endDate,
          },
          entry
        ),
      entry ? "Experience saved." : "Experience draft created."
    )
  }

  const feedback = (field: string) =>
    fieldErrors[field] ? (
      <small id={`experience-error-${field}`} className="admin-delete">
        {fieldErrors[field]}
      </small>
    ) : null
  const validation = (field: string) =>
    fieldErrors[field]
      ? {
          "aria-invalid": true,
          "aria-describedby": `experience-error-${field}`,
        }
      : {}

  return (
    <Modal
      open
      wide
      title={entry ? "Edit experience" : "Add experience"}
      description={
        entry
          ? "Save your details before changing publication status."
          : "New roles are saved as drafts."
      }
      onClose={close}
    >
      <form className="admin-stack" onSubmit={submit}>
        <fieldset disabled={busy} className="admin-fields min-w-0">
          {textFields.map(([key, label, maxLength]) => (
            <label className="admin-field" key={key}>
              {label}
              <Input
                value={fields[key]}
                required={key !== "location"}
                maxLength={maxLength}
                {...validation(key)}
                onChange={(event) => change(key, event.target.value)}
              />
              {feedback(key)}
            </label>
          ))}
          <label className="admin-field">
            Start Date
            <Input
              type="month"
              value={fields.startDate}
              required
              {...validation("startDate")}
              onChange={(event) => change("startDate", event.target.value)}
            />
            {feedback("startDate")}
          </label>
          <label className="admin-field">
            End Date
            <Input
              type="month"
              value={fields.endDate ?? ""}
              disabled={fields.current}
              min={fields.startDate || undefined}
              {...validation("endDate")}
              onChange={(event) =>
                change("endDate", event.target.value || null)
              }
            />
            {feedback("endDate")}
          </label>
          <label className="admin-field wide">
            <span>
              <input
                type="checkbox"
                checked={fields.current}
                onChange={(event) => change("current", event.target.checked)}
              />{" "}
              Currently Working
            </span>
            {fields.current && <small>Current role · Present</small>}
          </label>
          <label className="admin-field wide">
            Description
            <Textarea
              rows={4}
              required
              maxLength={5000}
              value={fields.description}
              {...validation("description")}
              onChange={(event) => change("description", event.target.value)}
            />
            {feedback("description")}
          </label>
          <label className="admin-field wide">
            Technologies / Skills
            <Input
              value={technologies}
              maxLength={1464}
              placeholder="Separate skills with commas"
              {...validation("technologies")}
              onChange={(event) => {
                setTechnologies(event.target.value)
                setDirty(true)
              }}
            />
            {feedback("technologies")}
          </label>
          <label className="admin-field">
            Display Order
            <Input
              type="number"
              required
              min={-1000000}
              max={1000000}
              value={displayOrder}
              {...validation("displayOrder")}
              onChange={(event) => {
                setDisplayOrder(event.target.value)
                setDirty(true)
              }}
            />
            {feedback("displayOrder")}
          </label>
          <div className="admin-field">
            <label htmlFor="experience-status">Status</label>
            <select
              id="experience-status"
              value={nextStatus}
              disabled={!entry || dirty}
              onChange={(event) =>
                setNextStatus(
                  experienceStatuses.find(
                    (status) => status === event.target.value
                  ) ?? ""
                )
              }
            >
              <option value="">{labels[entry?.status ?? "draft"]}</option>
              {entry &&
                nextStatuses(entry.status).map((status) => (
                  <option key={status} value={status}>
                    {labels[status]}
                  </option>
                ))}
            </select>
            {entry && (
              <Button
                type="button"
                variant="outline"
                disabled={dirty || !nextStatus}
                onClick={() => {
                  if (nextStatus)
                    void run(
                      () => setExperienceStatus(entry, nextStatus),
                      "Publication status updated."
                    )
                }}
              >
                Apply status
              </Button>
            )}
            {feedback("status")}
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
          <Button type="submit" disabled={busy || (!!entry && !dirty)}>
            {busy ? "Saving…" : entry ? "Save changes" : "Create draft"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
