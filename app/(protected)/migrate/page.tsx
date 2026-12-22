"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getApplications } from "../../../lib/local/applications";
import {
  clearLocalApplications,
  deleteLocalArchive,
  getAllLocalArchives,
  getLocalDataCounts,
} from "../../../lib/local/archives";
import { clearDb } from "../../../lib/local/db";
import { Application, ApplicationArchive } from "../../../lib/types";
import {
  classifyImportResponse,
  planMigrationCleanup,
  prepareArchiveImport,
} from "../../../lib/utils/local-archive";

interface ResultLine {
  text: string;
  isError: boolean;
}

function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function formatFoundPrompt(appCount: number, archiveCount: number): string {
  const parts: string[] = [];
  if (appCount > 0) {
    parts.push(pluralize(appCount, "saved application", "saved applications"));
  }
  if (archiveCount > 0) {
    parts.push(pluralize(archiveCount, "archive", "archives"));
  }
  return `We found ${parts.join(" and ")} on this browser \u2013 add them to your account?`;
}

export default function MigratePage() {
  const router = useRouter();
  const [status, setStatus] = useState("Checking for local data...");
  const [resultLines, setResultLines] = useState<ResultLine[] | null>(null);

  const [appsToMerge, setAppsToMerge] = useState<Application[]>([]);
  const [archivesToMerge, setArchivesToMerge] = useState<ApplicationArchive[]>([]);
  const [hasPromptData, setHasPromptData] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [intent, setIntent] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    // Read intent without triggering suspense requirements
    const urlParams = new URLSearchParams(window.location.search);
    const intentParam = urlParams.get("intent");
    if (isMounted) setIntent(intentParam);

    async function checkLocalData() {
      try {
        const counts = await getLocalDataCounts();

        if (counts.applications === 0 && counts.archives === 0) {
          if (isMounted) setStatus("No local data to sync. Redirecting...");
          setTimeout(() => router.push("/dashboard"), 1000);
          return;
        }

        const [localApps, localArchives] = await Promise.all([
          counts.applications > 0 ? getApplications() : Promise.resolve([]),
          counts.archives > 0 ? getAllLocalArchives() : Promise.resolve([]),
        ]);

        if (isMounted) {
          setAppsToMerge(localApps as Application[]);
          setArchivesToMerge(localArchives);
          setHasPromptData(true);
          setStatus(""); // clear status text to show prompt
        }
      } catch (err: unknown) {
        console.error("Local check failed:", err);
        setTimeout(() => router.push("/dashboard"), 1000);
      }
    }

    checkLocalData();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleMerge = async () => {
    if (!hasPromptData) return;
    setIsMerging(true);
    setResultLines(null);

    const hasApps = appsToMerge.length > 0;
    const hasArchives = archivesToMerge.length > 0;

    if (hasApps) {
      setStatus(`Syncing ${appsToMerge.length} local application(s) to your account...`);
    } else {
      setStatus(`Syncing ${archivesToMerge.length} local archive(s) to your account...`);
    }

    // 1) Migrate applications
    let appsOk: boolean | null = null;
    if (hasApps) {
      try {
        const res = await fetch("/api/applications/migrate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ applications: appsToMerge }),
        });

        if (!res.ok) {
          appsOk = false;
        } else {
          const data = await res.json().catch(() => ({}));
          const failedUpdates = typeof data.failed_updates === "number" ? data.failed_updates : 0;
          appsOk = failedUpdates === 0;
        }
      } catch (err: unknown) {
        console.error("Application migration failed:", err);
        appsOk = false;
      }
    }

    // 2) Migrate archives one at a time, oldest first
    const sortedArchives = [...archivesToMerge].sort((a, b) => {
      const ca = a.created_at || "";
      const cb = b.created_at || "";
      return ca < cb ? -1 : ca > cb ? 1 : 0;
    });

    const archiveOutcomes: { id: string; outcome: "imported" | "skip" | "stop" | "not_attempted" }[] = [];
    let stopReason: string | null = null;
    let networkStop = false;

    if (appsOk === false) {
      for (const arc of sortedArchives) {
        archiveOutcomes.push({ id: arc.id, outcome: "not_attempted" });
      }
    } else if (hasArchives) {
      setStatus(`Syncing ${sortedArchives.length} local archive(s) to your account...`);
      const nowIso = new Date().toISOString();

      for (let i = 0; i < sortedArchives.length; i++) {
        const arc = sortedArchives[i];
        const prepared = prepareArchiveImport(arc, nowIso);
        if (!prepared.ok) {
          archiveOutcomes.push({ id: arc.id, outcome: "skip" });
          continue;
        }

        let outcome: "imported" | "skip" | "stop";
        try {
          const res = await fetch("/api/archives/import", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(prepared.payload),
          });
          const body = await res.json().catch(() => ({}));
          const serverMsg = typeof body.error === "string" ? body.error : undefined;
          outcome = classifyImportResponse(res.status, serverMsg);
          if (outcome === "stop") {
            stopReason = serverMsg ?? null;
          }
        } catch (err: unknown) {
          console.error("Archive import failed:", err);
          outcome = classifyImportResponse(null);
          networkStop = true;
        }

        archiveOutcomes.push({ id: arc.id, outcome });

        if (outcome === "imported") {
          try {
            await deleteLocalArchive(arc.id);
          } catch (delErr: unknown) {
            console.error("Failed to delete imported local archive:", delErr);
          }
        } else if (outcome === "stop") {
          for (let j = i + 1; j < sortedArchives.length; j++) {
            archiveOutcomes.push({ id: sortedArchives[j].id, outcome: "not_attempted" });
          }
          break;
        }
      }
    }

    // 3) Cleanup
    const plan = planMigrationCleanup({ appsOk, archiveOutcomes });
    if (plan.clearApplications) {
      try {
        await clearLocalApplications();
      } catch (err: unknown) {
        console.error("Failed to clear local applications:", err);
      }
    }

    if (plan.clearEverything) {
      setStatus("Sync complete! Cleaning up...");
      try {
        await clearDb();
      } catch (err: unknown) {
        console.error("Failed to clear local database:", err);
      }
      setTimeout(() => router.push("/dashboard"), 1000);
      return;
    }

    // Partial or failed migration: show result lines + Continue button (no auto-redirect)
    const lines: ResultLine[] = [];
    if (appsOk === true) {
      lines.push({ text: "Your applications are synced.", isError: false });
    } else if (appsOk === false) {
      lines.push({
        text: "Couldn't sync your applications - they are still saved on this device and we will retry next visit.",
        isError: true,
      });
    }

    if (hasArchives) {
      const importedCount = archiveOutcomes.filter((o) => o.outcome === "imported").length;
      lines.push({
        text: `${importedCount} of ${pluralize(sortedArchives.length, "archive", "archives")} added.`,
        isError: false,
      });
      if (plan.keptArchiveIds.length > 0) {
        lines.push({
          text: `${pluralize(plan.keptArchiveIds.length, "archive", "archives")} stay on this device.`,
          isError: true,
        });
        if (stopReason) {
          lines.push({ text: stopReason, isError: true });
        } else if (networkStop) {
          lines.push({
            text: "Check your connection and try again next visit.",
            isError: true,
          });
        }
      }
    }

    setStatus("");
    setResultLines(lines);
  };

  const handleSkip = () => {
    router.push("/dashboard");
  };

  const handleDelete = async () => {
    try {
      await clearDb();
      router.push("/dashboard");
    } catch (err: unknown) {
      console.error("Failed to clear local data:", err);
      setStatus("");
      setResultLines([
        {
          text: err instanceof Error ? err.message : "Couldn't clear local data on this device.",
          isError: true,
        },
      ]);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-paper">
      <div className="w-full max-w-[600px] bg-card border border-hairline rounded-ledger p-6">
        <p className="font-label text-xs uppercase tracking-widest text-muted-ink mb-1">Migrate</p>
        <h1 className="font-display text-2xl font-normal text-ink mb-4">
          Setting up your account
        </h1>

        {status && (
          <p role="status" className="text-sm text-muted-ink mb-4">{status}</p>
        )}

        {hasPromptData && !isMerging && !resultLines && (
          <div className="mt-2">
            <p className="text-ink font-medium mb-5">
              {formatFoundPrompt(appsToMerge.length, archivesToMerge.length)}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 border-t border-hairline pt-3.5">
              <button
                onClick={handleDelete}
                className="btn-secondary rounded-ledger min-h-[44px] px-4 text-sm font-medium border-red-700 dark:border-red-500 text-red-700 dark:text-red-400 sm:order-first"
              >
                Not mine &ndash; delete it
              </button>
              <div className="flex flex-col sm:flex-row gap-3 sm:ml-auto">
                <button
                  onClick={handleSkip}
                  className="btn-secondary rounded-ledger min-h-[44px] px-4 text-sm font-medium"
                >
                  Skip for now
                </button>
                <button
                  onClick={handleMerge}
                  className={`rounded-ledger min-h-[44px] px-4 text-sm font-medium ${intent === "signup" ? "btn-primary" : "btn-secondary"}`}
                >
                  Yes, add them
                </button>
              </div>
            </div>
          </div>
        )}

        {resultLines && (
          <div className="mt-4 space-y-3">
            {resultLines.map((line, idx) => (
              <p
                key={idx}
                role="status"
                className={`text-sm ${line.isError ? "text-red-700 dark:text-red-400" : "text-ink"}`}
              >
                {line.text}
              </p>
            ))}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="btn-primary rounded-ledger min-h-[44px] px-4 text-sm font-medium"
              >
                Continue to dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
