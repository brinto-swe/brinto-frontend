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
  type ProfileImageField,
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
  label: `${label} URL`,
  type: "url",
  placeholder: "https://…",
}))

const contacts: Field[] = [
  { key: "whatsappPhone", label: "WhatsApp Phone Number" },
  { key: "qqNumber", label: "QQ Number" },
]
const qrUploads = [
  { field: "whatsappQr", purpose: "whatsapp-qr", label: "WhatsApp QR Image" },
  { field: "wechatQr", purpose: "wechat-qr", label: "WeChat QR Image" },
] as const

export function ProfileSettingsForm() {
  const { profile } = useInboxAndProfile()
  const [draft, setDraft] = useState<Partial<ProfileText>>({})
  const [images, setImages] = useState<
    Partial<Record<ProfileImageField, UploadedImage | null>>
  >({})
  const [uploads, setUploads] = useState<
    Partial<Record<ProfileImageField, boolean>>
  >({})
  const uploading = Object.values(uploads).some(Boolean)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const pending = useRef(false)
  const dirty = Object.keys(draft).length > 0 || Object.keys(images).length > 0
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
      for (const field of ["image", "whatsappQr", "wechatQr"] as const) {
        const image = images[field]
        if (image !== undefined)
          patch[field] = image ? { assetId: image.assetId } : null
      }
      await saveProfile(patch)
      setDraft({})
      setImages({})
      profile.retry()
      toast.success("Public profile saved.")
    } catch (cause) {
      const key =
        cause instanceof PortfolioRequestError
          ? Object.keys(cause.fields ?? {})[0]
          : undefined
      const field = [...personal, ...socials, ...contacts].find(
        (item) => item.key === key
      )
      const label =
        field?.label ?? qrUploads.find((item) => item.field === key)?.label
      setError(
        label
          ? `Check ${label.toLowerCase()}.`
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

  function changeImage(field: ProfileImageField, value: UploadedImage | null) {
    setError("")
    setImages((previous) => ({ ...previous, [field]: value }))
  }

  function trackUpload(field: ProfileImageField, active: boolean) {
    setUploads((previous) => ({ ...previous, [field]: active }))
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
                value={
                  images.image === undefined ? profile.data.image : images.image
                }
                onChange={(value) => changeImage("image", value)}
                onUploadingChange={(active) => trackUpload("image", active)}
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
              <h3>Contact information</h3>
              <p>
                WhatsApp and QQ numbers are public. Upload a QR image to show
                its contact button. Use a clear image with the complete white
                border.
              </p>
              <Fields fields={contacts} values={values} onChange={change} />
              {qrUploads.map(({ field, purpose, label }) => (
                <AdminImageUploader
                  key={field}
                  purpose={purpose}
                  label={label}
                  value={
                    images[field] === undefined
                      ? (profile.data?.[field] ?? null)
                      : images[field]
                  }
                  onChange={(value) => changeImage(field, value)}
                  onUploadingChange={(active) => trackUpload(field, active)}
                />
              ))}
            </fieldset>
            {error && <p role="alert">{error}</p>}
            <div className="admin-actions end">
              <Button
                type="button"
                variant="outline"
                disabled={!dirty || saving || uploading}
                onClick={() => {
                  setDraft({})
                  setImages({})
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
