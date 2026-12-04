const navigation = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Education", href: "#education" },
  { label: "Experience", href: "#experience" },
  { label: "Skills", href: "#skills" },
  { label: "Scientific Articles", href: "#scientific-articles" },
  { label: "Projects", href: "#projects" },
  { label: "Certifications", href: "#certifications" },
  { label: "Blogs", href: "/blogs" },
  { label: "Contact", href: "#contact" },
] as const

export function portfolioNavigation(
  showExperience = false,
  showScientificArticles = false
) {
  return navigation.filter(
    ({ href }) =>
      (showExperience || href !== "#experience") &&
      (showScientificArticles || href !== "#scientific-articles")
  )
}
