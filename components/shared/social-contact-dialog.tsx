"use client"

import Image from "next/image"
import { useState } from "react"
import { FaQq, FaWhatsapp, FaWeixin } from "react-icons/fa6"
import type { Language } from "@/data/blog/schema"
import type { PublicQr } from "@/data/profile-contact-api"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

const platforms = {
  WhatsApp: FaWhatsapp,
  WeChat: FaWeixin,
  QQ: FaQq,
}

type Props = { language: Language } & (
  | { platform: "WhatsApp"; qr: PublicQr; number: string }
  | { platform: "WeChat"; qr: PublicQr }
  | { platform: "QQ"; number: string }
)

export function SocialContactDialog(props: Props) {
  const { platform, language } = props
  const Icon = platforms[platform]
  const qr = "qr" in props ? props.qr : undefined
  const number = "number" in props ? props.number : undefined
  const bangla = language === "bn"
  const [feedback, setFeedback] = useState("")
  const [failedImage, setFailedImage] = useState<string>()

  async function copyNumber(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback(bangla ? "নম্বর কপি হয়েছে।" : "Number copied.")
    } catch {
      setFeedback(
        bangla
          ? "নম্বরটি নির্বাচন করে কপি করুন।"
          : "Select and copy the number manually."
      )
    }
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) setFeedback("")
      }}
    >
      <DialogTrigger aria-label={platform}>
        <Icon aria-hidden="true" />
      </DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain bg-white text-[#0b1b3b] motion-reduce:animate-none sm:max-w-md"
        aria-label={platform}
      >
        <div className="space-y-2 pr-8">
          <DialogTitle>{platform}</DialogTitle>
          <DialogDescription className="text-slate-600">
            {qr
              ? bangla
                ? "যোগাযোগ করতে কিউআর কোডটি স্ক্যান করুন।"
                : "Scan this QR code to connect."
              : bangla
                ? "যোগাযোগ করতে নিচের নম্বরটি ব্যবহার করুন।"
                : "Use the number below to connect."}
          </DialogDescription>
        </div>
        {qr &&
          (failedImage === qr.imageUrl ? (
            <p role="status">
              {bangla
                ? "কিউআর কোডটি লোড হয়নি।"
                : "The QR image could not be loaded."}
            </p>
          ) : (
            <Image
              src={qr.imageUrl}
              width={qr.width}
              height={qr.height}
              alt={qr.altText}
              unoptimized
              onError={() => setFailedImage(qr.imageUrl)}
              className="mx-auto block h-auto w-auto max-w-full object-contain"
            />
          ))}
        {number && (
          <div className="flex flex-wrap items-center gap-3">
            <bdi className="font-medium break-all" dir="ltr">
              {number}
            </bdi>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void copyNumber(number)}
            >
              {bangla ? "নম্বর কপি করুন" : "Copy Number"}
            </Button>
          </div>
        )}
        {number && (
          <p className="text-slate-600 empty:hidden" role="status">
            {feedback}
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
