// Building tagged links to the Quicktalog site. The app reads these tags into
// `users.utm_*` on a visitor's first page, lower-cased, and takes the channel
// from `utm_source` (see lib/attribution.ts and channels.ts), so the sources
// offered here are the ones the dashboard already names.

// The canonical host: quicktalog.app redirects here and keeps the query.
export const SITE = "https://www.quicktalog.app"

const HOSTS = new Set(["quicktalog.app", "www.quicktalog.app"])

export type Choice = { value: string; label: string }

// Pages from the site's sitemap worth sending people to.
export const PAGES: { group: string; rows: Choice[] }[] = [
  {
    group: "Main",
    rows: [
      { value: "/", label: "Home" },
      { value: "/auth?mode=signup", label: "Sign up" },
      { value: "/pricing", label: "Pricing" },
      { value: "/demo", label: "Demo" },
      { value: "/showcases", label: "Showcases" },
      { value: "/contact", label: "Contact" },
      { value: "/help", label: "Help" },
    ],
  },
  {
    group: "Docs",
    rows: [
      { value: "/docs", label: "Docs" },
      { value: "/docs/quickstart", label: "Quickstart" },
      { value: "/docs/tour", label: "Product tour" },
      { value: "/docs/quick-ai", label: "Quick AI" },
      { value: "/docs/qr-code", label: "QR code" },
    ],
  },
  {
    group: "Articles",
    rows: [
      { value: "/articles", label: "All articles" },
      { value: "/articles/digital-menu-for-restaurants", label: "Digital menu for restaurants" },
      { value: "/articles/digital-service-menu-salons-spas", label: "Service menu for salons & spas" },
      { value: "/articles/create-catalog-with-ai", label: "Create a catalog with AI" },
      { value: "/articles/qr-code-catalog-guide", label: "QR code catalog guide" },
      { value: "/articles/digital-catalog-alternatives", label: "Digital catalog alternatives" },
      { value: "/articles/businesses-that-need-digital-catalog", label: "Businesses that need a digital catalog" },
    ],
  },
]

// Where the link is posted. The first group matches the channels the
// dashboard names (channels.ts), so signups land under a readable label.
export const SOURCES: { group: string; rows: Choice[] }[] = [
  {
    group: "Search & ads",
    rows: [
      { value: "google", label: "Google" },
      { value: "bing", label: "Bing" },
    ],
  },
  {
    group: "Social",
    rows: [
      { value: "linkedin", label: "LinkedIn" },
      { value: "meta", label: "Facebook & Instagram" },
      { value: "x", label: "X (Twitter)" },
      { value: "youtube", label: "YouTube" },
      { value: "reddit", label: "Reddit" },
      { value: "tiktok", label: "TikTok" },
    ],
  },
  {
    group: "Other",
    rows: [
      { value: "producthunt", label: "Product Hunt" },
      { value: "newsletter", label: "Newsletter" },
    ],
  },
]

// What kind of traffic it is.
export const MEDIUMS: Choice[] = [
  { value: "cpc", label: "Paid search (cpc)" },
  { value: "paid_social", label: "Paid social" },
  { value: "social", label: "Organic social" },
  { value: "email", label: "Email" },
  { value: "referral", label: "Referral" },
  { value: "affiliate", label: "Affiliate" },
  { value: "partner", label: "Partner" },
  { value: "influencer", label: "Influencer" },
  { value: "display", label: "Display ads" },
  { value: "video", label: "Video" },
  { value: "qr", label: "QR code / print" },
]

// A free-text tag as it should be stored: lower case, accents dropped, and
// every run of spaces or punctuation merged into one underscore.
// "Spring Launch – 2026!" → "spring_launch_2026".
export const toTag = (input: string): string =>
  input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")

// The page part of the link: a path, or a pasted quicktalog.app URL.
export function toPath(input: string): { path: string } | { error: string } {
  const raw = input.trim()
  if (!raw) return { path: "/" }
  const looksLikeUrl = /^(https?:\/\/|www\.|quicktalog\.app)/i.test(raw)
  if (looksLikeUrl) {
    let url: URL
    try {
      url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    } catch {
      return { error: "That isn't a valid link." }
    }
    if (!HOSTS.has(url.hostname.toLowerCase())) {
      return { error: "Links must point to quicktalog.app." }
    }
    return { path: `${url.pathname}${url.search}${url.hash}` }
  }
  if (/\s/.test(raw)) return { error: "A path can't contain spaces." }
  // One leading slash: "//host" would be read as another site.
  return { path: `/${raw.replace(/^[/\\]+/, "")}` }
}

export type Tags = {
  source: string
  medium: string
  campaign: string
  content: string
  term: string
}

const KEYS = ["source", "medium", "campaign", "content", "term"] as const

// The tagged link. Any utm_* already on the path is replaced; other query
// parameters and a #fragment are kept.
export function buildUrl(path: string, tags: Tags): string {
  let url = new URL(path, SITE)
  if (url.origin !== SITE) url = new URL(SITE)
  for (const k of Array.from(url.searchParams.keys())) {
    if (k.toLowerCase().startsWith("utm_")) url.searchParams.delete(k)
  }
  for (const k of KEYS) {
    if (tags[k]) url.searchParams.set(`utm_${k}`, tags[k])
  }
  return url.toString()
}
