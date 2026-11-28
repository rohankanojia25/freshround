"use client";

import { useState } from "react";
import type { FounderRecord, LookupUsageStatus } from "@/lib/services/founderLookup";
import type { PlanTier } from "@/lib/config/plans";
import { FounderLookupPanel } from "@/components/drafts/founder-lookup-panel";
import { DraftEditor, type DraftVersion } from "@/components/drafts/draft-editor";

/**
 * One-click drafting: find the founder, then write the email automatically,
 * passing the founder we found straight to the editor.
 */
export function DraftWorkspace({
  matchId,
  companyName,
  companyDomain,
  initialFounder,
  initialUsage,
  gmailConnectedEmail,
  plan,
  initialVersions,
}: {
  matchId: string;
  companyName: string;
  companyDomain: string;
  initialFounder: FounderRecord | null;
  initialUsage: LookupUsageStatus;
  gmailConnectedEmail: string | null;
  plan: PlanTier;
  initialVersions: DraftVersion[];
}) {
  const [founder, setFounder] = useState<FounderRecord | null>(initialFounder);
  const [lookupDone, setLookupDone] = useState(Boolean(initialFounder));

  return (
    <div className="space-y-6">
      <FounderLookupPanel
        matchId={matchId}
        companyName={companyName}
        companyDomain={companyDomain}
        initialFounder={initialFounder}
        initialUsage={initialUsage}
        onResolved={(found) => {
          if (found) setFounder(found);
          setLookupDone(true);
        }}
      />

      <DraftEditor
        matchId={matchId}
        founderId={founder?.id ?? null}
        founderEmail={founder?.email ?? null}
        gmailConnectedEmail={gmailConnectedEmail}
        plan={plan}
        initialVersions={initialVersions}
        autoGenerate={lookupDone}
      />
    </div>
  );
}
