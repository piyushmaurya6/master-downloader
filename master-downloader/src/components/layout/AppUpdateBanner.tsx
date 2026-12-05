import React, { useEffect, useState } from "react";
import { ArrowUpCircle, ExternalLink, FileText, X } from "lucide-react";
import { checkForAppUpdate, type AppUpdateCheckResult } from "../../lib/githubUpdater";
import { formatBytes } from "../../lib/utils";

export const AppUpdateBanner: React.FC = () => {
  const [update, setUpdate] = useState<AppUpdateCheckResult | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [showNotes, setShowNotes] = useState(false);

  useEffect(() => {
    let active = true;
    checkForAppUpdate().then((res) => {
      if (active && res.updateAvailable) {
        setUpdate(res);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (!update || !update.updateAvailable || dismissed) {
    return null;
  }

  const downloadTarget = update.installerUrl || update.releaseUrl;

  return (
    <div className="mx-4 mt-3 px-4 py-2.5 rounded-xl bg-indigo-500/12 border border-indigo-400/30 text-xs text-slate-100 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ArrowUpCircle className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>
            <strong>Master Downloader v{update.latestVersion}</strong> is available on GitHub{" "}
            <span className="text-slate-400">
              (Current: v{update.currentVersion}
              {update.installerSize ? ` · ${formatBytes(update.installerSize)}` : ""})
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={downloadTarget}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold transition-colors"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Download v{update.latestVersion}</span>
          </a>

          {update.releaseNotes && (
            <button
              type="button"
              onClick={() => setShowNotes((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-slate-300 transition-colors"
            >
              <FileText className="w-3 h-3" />
              <span>Release Notes</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss update notification"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/[0.06]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {showNotes && update.releaseNotes && (
        <pre className="p-3 rounded-lg bg-[#07090E] border border-white/[0.08] text-[11px] font-mono text-slate-300 whitespace-pre-wrap max-h-36 overflow-y-auto">
          {update.releaseNotes}
        </pre>
      )}
    </div>
  );
};
