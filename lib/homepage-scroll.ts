export type HomepageSectionPosition = {
  id: string
  top: number
  visible: boolean
}

export function homepageScrollTargets(
  sections: readonly HomepageSectionPosition[],
  activationLine: number,
  atBottom: boolean
) {
  const visible = sections.filter(({ visible }) => visible)
  const active =
    (atBottom
      ? visible.at(-1)
      : visible.findLast(({ top }) => top <= activationLine)
    )?.id ?? "home"
  const next = atBottom
    ? undefined
    : visible.find(({ top }) => top > activationLine)?.id
  return { active, next }
}

export function homepageScrollBehavior(
  reducedMotion: boolean,
  lenisReady: boolean
) {
  return reducedMotion ? "instant" : lenisReady ? "lenis" : "smooth"
}
