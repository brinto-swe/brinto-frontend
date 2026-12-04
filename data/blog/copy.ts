import { profile } from "@/data/portfolio"
import type { Localized } from "./schema"

export const blogAuthor = { en: profile.name, bn: "কে এম মোজাদ্দেদুল ইসলাম" }

type FeedCopy = {
  badge: string
  title: string
  accent: string
  intro: string
  languages: string
  search: string
  clear: string
  filters: string
  all: string
  demo: string
  demoArticle: string
  allResults: string
  results: (visible: string, total: string) => string
  empty: string
  emptyHint: string
  loading: string
  unavailable: string
  loadMoreError: string
  queryLimit: string
  retry: string
  articleLoading: string
  articleUnavailable: string
  articleMissing: string
  articleMissingHint: string
  reset: string
  more: string
  end: string
  readMore: string
  close: string
  articleBody: string
  readTime: (minutes: string) => string
  share: string
  copy: string
  copied: string
  manualCopy: string
  link: string
  tags: string
  skip: string
}

export const feedCopy: Localized<FeedCopy> = {
  en: {
    badge: "Blogs",
    title: "Insights",
    accent: "& Articles",
    intro:
      "Thoughts, tutorials, research notes, and experiments on AI, web development, and modern software engineering.",
    languages: "Reading language",
    search: "Search articles…",
    clear: "Clear search",
    filters: "Filter by category",
    all: "All Posts",
    demo: "Demo articles",
    demoArticle: "Demo",
    allResults: "All posts",
    results: (visible, total) => `Showing ${visible} of ${total} posts`,
    empty: "No matching articles",
    emptyHint: "Try a different search term or choose another category.",
    loading: "Loading articles…",
    unavailable: "Articles are temporarily unavailable.",
    loadMoreError: "More articles couldn’t be loaded.",
    queryLimit: "Use up to 16 different words in your search.",
    retry: "Try again",
    articleLoading: "Loading article…",
    articleUnavailable: "This article couldn’t be loaded.",
    articleMissing: "Article not found",
    articleMissingHint:
      "This article may have moved or is no longer available.",
    reset: "Reset filters",
    more: "Load More Posts",
    end: "You’ve reached the end of the feed.",
    readMore: "Read More",
    close: "Close article",
    articleBody: "Article body",
    readTime: (minutes) => `${minutes} min read`,
    share: "Share",
    copy: "Copy Link",
    copied: "Article link copied.",
    manualCopy:
      "Automatic copy is unavailable. Select and copy the link below.",
    link: "Article link",
    tags: "Article tags",
    skip: "Skip to articles",
  },
  bn: {
    badge: "ব্লগ",
    title: "ভাবনা",
    accent: "ও নিবন্ধ",
    intro:
      "কৃত্রিম বুদ্ধিমত্তা, ওয়েব ডেভেলপমেন্ট ও আধুনিক সফটওয়্যার প্রকৌশল নিয়ে ভাবনা, টিউটোরিয়াল, গবেষণার নোট ও পরীক্ষা-নিরীক্ষা।",
    languages: "পড়ার ভাষা",
    search: "নিবন্ধ খুঁজুন…",
    clear: "অনুসন্ধান মুছুন",
    filters: "বিষয় অনুযায়ী ছাঁকুন",
    all: "সব লেখা",
    demo: "নমুনা নিবন্ধ",
    demoArticle: "নমুনা",
    allResults: "সব লেখা",
    results: (visible, total) =>
      `মোট ${total}টি লেখার মধ্যে ${visible}টি দেখানো হচ্ছে`,
    empty: "মিলে যায় এমন নিবন্ধ নেই",
    emptyHint: "ভিন্ন শব্দ দিয়ে খুঁজুন অথবা অন্য বিষয় বেছে নিন।",
    loading: "নিবন্ধ লোড হচ্ছে…",
    unavailable: "নিবন্ধগুলো সাময়িকভাবে পাওয়া যাচ্ছে না।",
    loadMoreError: "আরও নিবন্ধ লোড করা যায়নি।",
    queryLimit: "অনুসন্ধানে সর্বোচ্চ ১৬টি ভিন্ন শব্দ ব্যবহার করুন।",
    retry: "আবার চেষ্টা করুন",
    articleLoading: "নিবন্ধ লোড হচ্ছে…",
    articleUnavailable: "এই নিবন্ধটি লোড করা যায়নি।",
    articleMissing: "নিবন্ধটি পাওয়া যায়নি",
    articleMissingHint: "নিবন্ধটি সরানো হয়ে থাকতে পারে বা আর উপলভ্য নেই।",
    reset: "ফিল্টার সরান",
    more: "আরও লেখা দেখুন",
    end: "সব লেখা দেখানো হয়েছে।",
    readMore: "আরো পড়ুন",
    close: "নিবন্ধ বন্ধ করুন",
    articleBody: "নিবন্ধের মূল লেখা",
    readTime: (minutes) => `পড়তে ${minutes} মিনিট`,
    share: "শেয়ার",
    copy: "লিংক কপি",
    copied: "নিবন্ধের লিংক কপি হয়েছে।",
    manualCopy: "স্বয়ংক্রিয়ভাবে কপি করা যায়নি। নিচের লিংকটি নির্বাচন করে কপি করুন।",
    link: "নিবন্ধের লিংক",
    tags: "নিবন্ধের ট্যাগ",
    skip: "নিবন্ধে যান",
  },
}

export const banglaNavigation = {
  Home: "হোম",
  About: "পরিচিতি",
  Education: "শিক্ষা",
  Experience: "অভিজ্ঞতা",
  "Scientific Articles": "বৈজ্ঞানিক প্রবন্ধ",
  Skills: "দক্ষতা",
  Projects: "প্রকল্প",
  Certifications: "সনদ",
  Blogs: "ব্লগ",
  Contact: "যোগাযোগ",
}
