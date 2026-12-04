"use client"

import { createContext, useContext } from "react"
import { useProjectQuery } from "@/hooks/use-project-query"
import {
  messageSummaryPath,
  ownerProfilePath,
  readMessageSummary,
  readOwnerProfile,
} from "@/data/profile-contact-api"

export function useInboxAndProfileQueries() {
  return {
    inbox: useProjectQuery(messageSummaryPath, readMessageSummary),
    profile: useProjectQuery(ownerProfilePath, readOwnerProfile),
  }
}

export const InboxAndProfileContext = createContext<ReturnType<
  typeof useInboxAndProfileQueries
> | null>(null)

export function useInboxAndProfile() {
  const value = useContext(InboxAndProfileContext)
  if (!value) throw new Error("The inbox and profile require the Admin shell.")
  return value
}
