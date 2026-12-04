"use client"

import { useEffect, useState, type FormEvent } from "react"
import { GraduationCap, Pencil, Plus, Search, Trash2 } from "lucide-react"
import Image from "next/image"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import {
  deleteEducation,
  readOwnerEducation,
  saveEducation,
  type OwnerEducation,
} from "@/data/education-api"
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
  type Field,
} from "./ui"

const fields: Field[] = [
  { key: "institution", label: "Institution", required: true },
  { key: "degree", label: "Degree", required: true },
  { key: "department", label: "Department", wide: true },
  { key: "start", label: "Start date", type: "month" },
  { key: "end", label: "End date", type: "month" },
  { key: "current", label: "Currently studying", type: "switch", wide: true },
  { key: "description", label: "Description", type: "textarea", wide: true },
  {
    key: "research",
    label: "Research interests",
    type: "textarea",
    wide: true,
  },
]

function EducationForm({
  entry,
  onClose,
  onSave,
}: {
  entry: OwnerEducation | null
  onClose: () => void
  onSave: () => void
}) {
  const [values, setValues] = useState(() => ({
    institution: entry?.institution ?? "",
    degree: entry?.degree ?? "",
    department: entry?.department ?? "",
    start: entry?.start ?? "",
    end: entry?.end ?? "",
    current: String(entry?.current ?? false),
    description: entry?.description ?? "",
    research: entry?.research ?? "",
  }))
  const [logo, setLogo] = useState<UploadedImage | null>(entry?.logo ?? null)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const current = values.current === "true"

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || uploading) return
    setError("")
    setSaving(true)
    try {
      await saveEducation(
        {
          ...values,
          current,
          end: current ? "" : values.end,
          ...(logo?.assetId !== entry?.logo?.assetId && {
            assetId: logo?.assetId ?? null,
          }),
        },
        entry?.id
      )
      toast.success(
        entry ? "Education entry updated." : "Education entry published."
      )
      onSave()
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "The education entry could not be saved."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      wide
      title={entry ? "Edit education entry" : "Add education entry"}
      description={
        entry
          ? "Update this education record."
          : "New entries appear on the public Education timeline."
      }
      open
      onClose={() => {
        if (!saving) onClose()
      }}
    >
      <form onSubmit={submit} className="space-y-4">
        <fieldset disabled={saving} className="min-w-0 space-y-4">
          <Fields
            fields={
              current ? fields.filter(({ key }) => key !== "end") : fields
            }
            values={values}
            onChange={(key, value) =>
              setValues((previous) => ({ ...previous, [key]: value }))
            }
          />
          <AdminImageUploader
            purpose="education-logo"
            label="University logo"
            value={logo}
            onChange={setLogo}
            onUploadingChange={setUploading}
          />
        </fieldset>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="admin-actions end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving || uploading}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "loaded"; items: OwnerEducation[] }

export function EducationAdmin({
  find,
  create,
}: {
  find: string
  create: boolean
}) {
  const [query, setQuery] = useState(find)
  const [editor, setEditor] = useState<OwnerEducation | null | undefined>(
    create ? null : undefined
  )
  const [remove, setRemove] = useState<OwnerEducation | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState("")
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<ListState>({ status: "loading" })

  useEffect(() => {
    const controller = new AbortController()
    readOwnerEducation(controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) setState({ status: "loaded", items })
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setState({
            status: "error",
            message:
              error instanceof Error
                ? error.message
                : "Education is unavailable.",
          })
        }
      }
    )
    return () => controller.abort()
  }, [revision])

  function refresh() {
    setState({ status: "loading" })
    setRevision((value) => value + 1)
  }

  async function confirmDelete() {
    if (!remove || deleting) return
    setDeleting(true)
    setDeleteError("")
    try {
      await deleteEducation(remove.id)
      setRemove(null)
      toast.success("Education entry deleted.")
      refresh()
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "The education entry could not be deleted."
      )
    } finally {
      setDeleting(false)
    }
  }

  const rows =
    state.status === "loaded"
      ? state.items.filter(({ institution, degree, department }) =>
          `${institution} ${degree} ${department ?? ""}`
            .toLowerCase()
            .includes(query.trim().toLowerCase())
        )
      : []

  return (
    <div className="admin-stack">
      <Heading
        title="Education"
        description="Manage the academic records displayed on your portfolio."
      >
        <Button onClick={() => setEditor(null)}>
          <Plus size={17} /> Add education entry
        </Button>
      </Heading>
      <div className="admin-toolbar">
        <div className="admin-search-field">
          <Search size={16} />
          <Input
            aria-label="Search education"
            placeholder="Search education…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>
      <div className="admin-card">
        {state.status === "loading" && (
          <p role="status" className="p-4">
            Loading education entries…
          </p>
        )}
        {state.status === "error" && (
          <div className="space-y-3 p-4">
            <p role="alert">{state.message}</p>
            <Button variant="outline" onClick={refresh}>
              Retry
            </Button>
          </div>
        )}
        {state.status === "loaded" &&
          (rows.length ? (
            <div
              className="admin-table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Education records"
            >
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Institution</th>
                    <th scope="col">Degree</th>
                    <th scope="col">Dates</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((entry) => (
                    <tr key={entry.id}>
                      <th scope="row">
                        <span className="admin-name">
                          <span className="relative grid size-10 shrink-0 place-items-center rounded-md bg-muted">
                            {entry.logo ? (
                              <Image
                                src={entry.logo.imageUrl}
                                alt=""
                                fill
                                unoptimized
                                className="object-contain p-1"
                              />
                            ) : (
                              <GraduationCap size={18} aria-hidden="true" />
                            )}
                          </span>
                          {entry.institution}
                        </span>
                      </th>
                      <td>{entry.degree}</td>
                      <td>
                        {[entry.start, entry.current ? "Present" : entry.end]
                          .filter(Boolean)
                          .join(" – ") ||
                          entry.duration ||
                          "—"}
                      </td>
                      <td>
                        <Badge tone={entry.current ? "green" : "neutral"}>
                          {entry.current
                            ? "In progress"
                            : entry.current === false
                              ? "Completed"
                              : "—"}
                        </Badge>
                        {(entry.status !== "published" ||
                          entry.visibility !== "public") && (
                          <span className="ml-2 text-muted-foreground">
                            {entry.status === "draft" ? "Draft" : "Not public"}
                          </span>
                        )}
                      </td>
                      <td>
                        <RowActions
                          label={entry.degree}
                          actions={[
                            {
                              name: "Edit",
                              icon: Pencil,
                              run: () => setEditor(entry),
                            },
                            {
                              name: "Delete",
                              icon: Trash2,
                              danger: true,
                              run: () => {
                                setDeleteError("")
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
                query.trim()
                  ? "No matching education entries"
                  : "No education entries yet"
              }
            />
          ))}
      </div>
      {editor !== undefined && (
        <EducationForm
          entry={editor}
          onClose={() => setEditor(undefined)}
          onSave={() => {
            if (!editor) setQuery("")
            setEditor(undefined)
            refresh()
          }}
        />
      )}
      <Confirm
        title="Delete education entry?"
        description={`“${remove?.degree ?? ""}” will be removed from the Education workspace and public timeline.`}
        open={!!remove}
        onClose={() => setRemove(null)}
        onConfirm={confirmDelete}
        pending={deleting}
        error={deleteError}
      />
    </div>
  )
}
