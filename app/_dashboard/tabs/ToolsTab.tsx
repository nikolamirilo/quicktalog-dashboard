"use client"

import { SectionHeading } from "../ui"
import UtmGenerator from "../tools/UtmGenerator"

// Small helpers for running marketing and support, one card per tool.
export default function ToolsTab({ knownCampaigns }: { knownCampaigns: string[] }) {
  return (
    <div className="space-y-6">
      <SectionHeading
        title="Tools"
        subtitle="Helpers for marketing and support. They don't depend on the date range or filters."
      />
      <section className="animate-chart-in grid grid-cols-1 gap-4">
        <UtmGenerator knownCampaigns={knownCampaigns} />
      </section>
    </div>
  )
}
