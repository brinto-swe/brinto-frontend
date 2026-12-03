"use client"

import { useEffect, useState } from "react"
import {
  readOwnerEducation,
  saveEducationLogo,
  type OwnerEducation,
} from "@/data/education-api"
import { AdminImageUploader, type UploadedImage } from "./image-uploader"
import { Button } from "./ui"

function LogoEditor({ entry }: { entry: OwnerEducation }) {
  const [saved, setSaved] = useState(entry.logo)
  const [logo, setLogo] = useState<UploadedImage | null>(entry.logo)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const dirty = logo?.assetId !== saved?.assetId

  async function save() {
    if (!dirty || saving || uploading) return
    setSaving(true)
    setError("")
    setNotice("")
    try {
      const result = await saveEducationLogo(entry.id, logo?.assetId ?? null)
      setSaved(result.logo)
      setLogo(result.logo)
      setNotice("University logo saved.")
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not save the logo."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3">
      <h3 className="font-semibold">{entry.degree}</h3>
      <p>{entry.institution}</p>
      <fieldset disabled={saving}>
        <AdminImageUploader
          purpose="education-logo"
          label={`University logo for ${entry.degree}`}
          value={logo}
          onChange={(image) => {
            setLogo(image)
            setNotice("")
            setError("")
          }}
          onUploadingChange={setUploading}
        />
      </fieldset>
      <Button
        type="button"
        disabled={!dirty || uploading || saving}
        onClick={save}
      >
        {saving ? "Saving…" : "Save logo"}
      </Button>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}

type LoadState =
  | { status: "loading" }
  | { status: "loaded"; items: OwnerEducation[] }
  | { status: "error" }

export function EducationLogos() {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<LoadState>({ status: "loading" })

  useEffect(() => {
    const controller = new AbortController()
    readOwnerEducation(controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) setState({ status: "loaded", items })
      },
      () => {
        if (!controller.signal.aborted) setState({ status: "error" })
      }
    )
    return () => controller.abort()
  }, [attempt])

  return (
    <section
      className="admin-card space-y-4 p-4"
      aria-labelledby="education-logos-title"
    >
      <h2 id="education-logos-title" className="font-semibold">
        Published university logos
      </h2>
      {state.status === "loading" && (
        <p role="status">Loading published education records…</p>
      )}
      {state.status === "error" && (
        <>
          <p role="alert">Published education records could not be loaded.</p>
          <Button
            type="button"
            onClick={() => {
              setState({ status: "loading" })
              setAttempt((value) => value + 1)
            }}
          >
            Retry
          </Button>
        </>
      )}
      {state.status === "loaded" &&
        (state.items.length ? (
          <div className="grid gap-6 md:grid-cols-2">
            {state.items.map((entry) => (
              <LogoEditor key={entry.id} entry={entry} />
            ))}
          </div>
        ) : (
          <p>No published education records are available yet.</p>
        ))}
    </section>
  )
}
