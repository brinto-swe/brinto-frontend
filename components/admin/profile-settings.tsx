"use client"

import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"
import { AdminImageUploader, type UploadedImage } from "./image-uploader"
import { useInboxAndProfile } from "./inbox-profile-context"
import { Button, Fields, Heading, type Field } from "./ui"
import {
  PortfolioRequestError,
  saveProfile,
  profileTextKeys,
  socialLabels,
  type ProfilePatch,
  type ProfileText,
} from "@/data/profile-contact-api"

const personal: Field[] = [
  { key: "name", label: "Full name" },
  { key: "nickname", label: "Nickname" },
  { key: "title", label: "Professional title", wide: true },
  { key: "location", label: "Location" },
  { key: "email", label: "Public email", type: "email" },
  { key: "phone", label: "Public phone" },
  { key: "bio", label: "Short biography", type: "textarea", wide: true },
  {
    key: "research",
    label: "Research interests",
    type: "textarea",
    wide: true,
  },
]
const socials: Field[] = Object.entries(socialLabels).map(([key, label]) => ({
  key,
  label,
  type: "url",
  placeholder: "https://…",
}))

export function ProfileSettingsForm() {
  const { profile } = useInboxAndProfile()
  const [draft, setDraft] = useState<Partial<ProfileText>>({})
  const [image, setImage] = useState<UploadedImage | null>()
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const pending = useRef(false)
  const dirty = Object.keys(draft).length > 0 || image !== undefined
  const values = Object.fromEntries(
    profileTextKeys.map((key) => [key, draft[key] ?? profile.data?.[key] ?? ""])
  )

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!dirty || uploading || pending.current || !profile.data) return
    pending.current = true
    setSaving(true)
    setError("")
    try {
      const patch: ProfilePatch = { ...draft }
      if (image !== undefined)
        patch.image = image ? { assetId: image.assetId } : null
      await saveProfile(patch)
      setDraft({})
      setImage(undefined)
      profile.retry()
      toast.success("Public profile saved.")
    } catch (cause) {
      const key =
        cause instanceof PortfolioRequestError
          ? Object.keys(cause.fields ?? {})[0]
          : undefined
      const field = [...personal, ...socials].find((item) => item.key === key)
      setError(
        field
          ? `Check ${field.label.toLowerCase()}.`
          : cause instanceof PortfolioRequestError
            ? cause.message
            : "Your profile could not be saved. Try again."
      )
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  function change(key: string, value: string) {
    setError("")
    setDraft((previous) => ({ ...previous, [key]: value }))
  }

  return (
    <div className="admin-stack">
      <Heading
        title="Profile Settings"
        description="Manage the bio, contact details, and links shown on your public portfolio."
      />
      {profile.loading ? (
        <p role="status">Loading profile…</p>
      ) : profile.error ? (
        <div className="admin-demo-notice" role="alert">
          Profile settings are unavailable.{" "}
          <Button variant="outline" onClick={profile.retry}>
            Retry
          </Button>
        </div>
      ) : (
        profile.data && (
          <form className="admin-stack" onSubmit={submit}>
            <fieldset
              className="admin-card admin-form-card min-w-0"
              disabled={saving}
            >
              <h2>Personal information</h2>
              <p>
                Details saved here are public. Your sign-in email is managed
                separately.
              </p>
              <AdminImageUploader
                purpose="profile"
                value={image === undefined ? profile.data.image : image}
                onChange={setImage}
                onUploadingChange={setUploading}
                label="Profile picture"
              />
              <Fields fields={personal} values={values} onChange={change} />
            </fieldset>
            <fieldset
              className="admin-card admin-form-card min-w-0"
              disabled={saving}
            >
              <h2>Social links</h2>
              <p>Use HTTPS URLs. Leave unused profiles blank.</p>
              <Fields fields={socials} values={values} onChange={change} />
            </fieldset>
            {error && <p role="alert">{error}</p>}
            <div className="admin-actions end">
              <Button
                type="button"
                variant="outline"
                disabled={!dirty || saving || uploading}
                onClick={() => {
                  setDraft({})
                  setImage(undefined)
                  setError("")
                }}
              >
                Discard changes
              </Button>
              <Button type="submit" disabled={!dirty || saving || uploading}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </form>
        )
      )}
    </div>
  )
}
