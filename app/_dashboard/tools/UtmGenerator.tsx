"use client"

import { useId, useState } from "react"
import { Check, Copy, ExternalLink, Link2, RotateCcw } from "lucide-react"

import { Card } from "@/components/charts"
import { cx } from "@/lib/utils/cx"

import {
  MEDIUMS,
  PAGES,
  SITE,
  SOURCES,
  buildUrl,
  toPath,
  toTag,
  type Choice,
} from "./utm"

const OTHER = "__other"

const controlCls =
  "h-11 w-full min-w-0 rounded-md border-[1.5px] border-line-strong bg-card px-3 text-[15px] text-ink transition-[border-color,box-shadow] placeholder:text-placeholder hover:border-line-hover focus-visible:border-amber focus-visible:ring-4 focus-visible:ring-amber/25 focus-visible:outline-none"

const buttonCls =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-[14px] font-semibold transition duration-200 hover:-translate-y-0.5 active:scale-[0.98] aria-disabled:pointer-events-none aria-disabled:opacity-50 disabled:pointer-events-none disabled:opacity-50"
const secondaryCls =
  "border-[1.5px] border-line-strong bg-card/70 text-ink hover:border-line-hover"

function FieldShell({
  id,
  label,
  required,
  hint,
  children,
}: {
  id: string
  label: string
  required?: boolean
  hint?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-[14px] font-semibold text-ink">
        {label}
        {required ? (
          <span className="text-amber-ink"> *</span>
        ) : (
          <span className="font-normal text-ink-3"> (optional)</span>
        )}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-[12.5px] text-ink-3" aria-live="polite">
          {hint}
        </p>
      )}
    </div>
  )
}

// Shows what free text will be sent as, once it differs from what was typed.
function TagHint({ input, fallback }: { input: string; fallback?: string }) {
  const tag = toTag(input)
  if (!input.trim()) return fallback ? <>{fallback}</> : null
  if (!tag) return <>Use at least one letter or digit.</>
  if (tag === input) return fallback ? <>{fallback}</> : null
  return (
    <>
      Sent as <code className="font-semibold text-ink-2">{tag}</code>
    </>
  )
}

// A dropdown with an "Other" choice that opens a text field.
function PickField({
  label,
  required,
  groups,
  choice,
  onChoice,
  custom,
  onCustom,
  placeholder,
  otherLabel,
  hint,
}: {
  label: string
  required?: boolean
  groups: { group: string | null; rows: Choice[] }[]
  choice: string
  onChoice: (v: string) => void
  custom: string
  onCustom: (v: string) => void
  placeholder: string
  otherLabel: string
  hint?: React.ReactNode
}) {
  const id = useId()
  const option = (c: Choice) => (
    <option key={c.value} value={c.value}>
      {c.label}
    </option>
  )
  return (
    <FieldShell id={id} label={label} required={required} hint={hint}>
      <select
        id={id}
        value={choice}
        onChange={(e) => onChoice(e.target.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={cx(controlCls, !choice && "text-placeholder")}
      >
        <option value="">Choose…</option>
        {groups.map((g) =>
          g.group ? (
            <optgroup key={g.group} label={g.group}>
              {g.rows.map(option)}
            </optgroup>
          ) : (
            g.rows.map(option)
          ),
        )}
        <option value={OTHER}>{otherLabel}</option>
      </select>
      {choice === OTHER && (
        <input
          type="text"
          value={custom}
          onChange={(e) => onCustom(e.target.value)}
          placeholder={placeholder}
          aria-label={`${label}, custom`}
          autoFocus
          className={controlCls}
        />
      )}
    </FieldShell>
  )
}

function TextField({
  label,
  required,
  value,
  onChange,
  placeholder,
  suggestions,
  hint,
}: {
  label: string
  required?: boolean
  value: string
  onChange: (v: string) => void
  placeholder: string
  suggestions?: string[]
  hint?: React.ReactNode
}) {
  const id = useId()
  const listId = `${id}-list`
  return (
    <FieldShell id={id} label={label} required={required} hint={hint}>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        list={suggestions?.length ? listId : undefined}
        aria-describedby={hint ? `${id}-hint` : undefined}
        autoComplete="off"
        className={controlCls}
      />
      {suggestions?.length ? (
        <datalist id={listId}>
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      ) : null}
    </FieldShell>
  )
}

const EMPTY = {
  page: "/",
  pageCustom: "",
  source: "",
  sourceCustom: "",
  medium: "",
  mediumCustom: "",
  campaign: "",
  content: "",
  term: "",
}

// Builds a link to the Quicktalog site with UTM tags, so signups from it show
// up under the right source, medium and campaign on Acquisition.
export default function UtmGenerator({
  knownCampaigns,
}: {
  knownCampaigns: string[] // campaigns already on signups, for consistent names
}) {
  const [f, setF] = useState(EMPTY)
  const [copied, setCopied] = useState<string | null>(null)
  const set = <K extends keyof typeof EMPTY>(k: K) => (v: string) =>
    setF((prev) => ({ ...prev, [k]: v }))

  const page = f.page === OTHER ? toPath(f.pageCustom) : { path: f.page }
  const tags = {
    source: f.source === OTHER ? toTag(f.sourceCustom) : f.source,
    medium: f.medium === OTHER ? toTag(f.mediumCustom) : f.medium,
    campaign: toTag(f.campaign),
    content: toTag(f.content),
    term: toTag(f.term),
  }
  const missing = [
    !tags.source && "a source",
    !tags.medium && "a medium",
    !tags.campaign && "a campaign",
  ].filter(Boolean) as string[]
  const pageError = "error" in page ? page.error : null
  const url = !pageError && "path" in page && !missing.length ? buildUrl(page.path, tags) : null

  const copy = async () => {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setCopied(url)
    } catch {
      setCopied(null)
    }
  }
  const isCopied = copied != null && copied === url

  const missingText =
    missing.length === 1
      ? missing[0]
      : `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}`

  return (
    <Card className="flex flex-col gap-6 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-[38px] shrink-0 place-items-center rounded-[12px] border border-amber/30 bg-amber-soft text-amber-ink">
          <Link2 className="size-[18px]" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-[18px] font-extrabold tracking-[-0.015em] text-ink">
            UTM link generator
          </h3>
          <p className="mt-0.5 text-[14px] text-ink-2">
            A tagged link to {SITE.replace("https://", "")}. Signups who first
            arrive through it are counted under its source, medium and campaign
            on Acquisition.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <PickField
            label="Page"
            required
            groups={PAGES}
            choice={f.page}
            onChoice={set("page")}
            custom={f.pageCustom}
            onCustom={set("pageCustom")}
            placeholder="/docs/themes or a quicktalog.app link"
            otherLabel="Other page…"
            hint={
              f.page === OTHER
                ? (pageError ?? "A path on the site, or paste a quicktalog.app link.")
                : undefined
            }
          />
        </div>
        <PickField
          label="Source"
          required
          groups={SOURCES}
          choice={f.source}
          onChoice={set("source")}
          custom={f.sourceCustom}
          onCustom={set("sourceCustom")}
          placeholder="e.g. Indie Hackers"
          otherLabel="Other source…"
          hint={
            f.source === OTHER ? (
              <TagHint input={f.sourceCustom} />
            ) : (
              "Where the link is posted: the site, app or list."
            )
          }
        />
        <PickField
          label="Medium"
          required
          groups={[{ group: null, rows: MEDIUMS }]}
          choice={f.medium}
          onChoice={set("medium")}
          custom={f.mediumCustom}
          onCustom={set("mediumCustom")}
          placeholder="e.g. podcast"
          otherLabel="Other medium…"
          hint={
            f.medium === OTHER ? (
              <TagHint input={f.mediumCustom} />
            ) : (
              "The kind of traffic: paid, organic, email…"
            )
          }
        />
        <TextField
          label="Campaign"
          required
          value={f.campaign}
          onChange={set("campaign")}
          placeholder="e.g. Spring launch 2026"
          suggestions={knownCampaigns}
          hint={<TagHint input={f.campaign} fallback="Pick an earlier name to group them." />}
        />
        <TextField
          label="Content"
          value={f.content}
          onChange={set("content")}
          placeholder="e.g. Hero banner A"
          hint={<TagHint input={f.content} fallback="Tells apart ads or links in one campaign." />}
        />
        <TextField
          label="Term"
          value={f.term}
          onChange={set("term")}
          placeholder="e.g. digital menu"
          hint={<TagHint input={f.term} fallback="The paid search keyword." />}
        />
      </div>

      <div className="flex flex-col gap-3 rounded-md bg-bg-alt/70 p-4">
        <p className="text-[13px] font-bold tracking-[0.06em] text-ink-3 uppercase">
          Your link
        </p>
        {url ? (
          <output
            aria-live="polite"
            className="block font-mono text-[14px] leading-relaxed break-all text-ink select-all"
          >
            {url}
          </output>
        ) : (
          <p className="text-[14px] text-ink-2" aria-live="polite">
            {pageError ? `Fix the page: ${pageError}` : `Add ${missingText} to get the link.`}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={copy}
            disabled={!url}
            className={cx(
              buttonCls,
              "bg-amber text-on-amber shadow-amber hover:bg-amber-hover",
            )}
          >
            {isCopied ? (
              <Check className="size-4" aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            {isCopied ? "Copied" : "Copy link"}
          </button>
          <a
            href={url ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!url}
            tabIndex={url ? undefined : -1}
            className={cx(buttonCls, secondaryCls)}
          >
            <ExternalLink className="size-4" aria-hidden="true" />
            Open
          </a>
          <button
            type="button"
            onClick={() => {
              setF(EMPTY)
              setCopied(null)
            }}
            className={cx(buttonCls, "text-ink-2 hover:bg-ink/[0.05] hover:text-ink")}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>
    </Card>
  )
}
