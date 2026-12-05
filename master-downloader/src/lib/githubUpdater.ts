export const CURRENT_APP_VERSION = "1.1.0";
export const GITHUB_REPO = "piyushmaurya6/master-downloader";

export interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

export interface AppUpdateCheckResult {
  status: "update_available" | "up_to_date" | "no_releases" | "error";
  updateAvailable: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseName: string;
  releaseNotes: string;
  releaseUrl: string;
  installerName: string;
  installerUrl: string;
  installerSize: number;
  error?: string;
}

export function parseSemver(raw: string): [number, number, number] {
  const cleaned = String(raw || "").trim().replace(/^[vV]/, "");
  const core = cleaned.split(/[-+]/)[0] || "";
  const parts = core.split(".").map((segment) => {
    const n = parseInt(segment.replace(/[^\d]/g, ""), 10);
    return Number.isFinite(n) ? n : 0;
  });
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

export function isNewerVersion(latest: string, current: string): boolean {
  const [lMaj, lMin, lPat] = parseSemver(latest);
  const [cMaj, cMin, cPat] = parseSemver(current);
  if (lMaj !== cMaj) return lMaj > cMaj;
  if (lMin !== cMin) return lMin > cMin;
  return lPat > cPat;
}

export function selectMasterAsset(
  assets: GitHubReleaseAsset[] = []
): GitHubReleaseAsset | null {
  const valid = assets.filter(
    (a) => a && typeof a.name === "string" && typeof a.browser_download_url === "string"
  );
  if (!valid.length) return null;

  return (
    valid.find((a) => {
      const n = a.name.toLowerCase();
      return n.endsWith(".exe") && n.includes("master") && n.includes("setup");
    }) ??
    valid.find((a) => a.name.toLowerCase().endsWith(".exe") && a.name.toLowerCase().includes("setup")) ??
    valid.find((a) => a.name.toLowerCase().endsWith(".exe")) ??
    null
  );
}

export async function checkForAppUpdate(
  repo: string = GITHUB_REPO,
  currentVersion: string = CURRENT_APP_VERSION
): Promise<AppUpdateCheckResult> {
  const fallbackUrl = `https://github.com/${repo}/releases`;
  const base: AppUpdateCheckResult = {
    status: "error",
    updateAvailable: false,
    currentVersion,
    latestVersion: currentVersion,
    releaseName: "",
    releaseNotes: "",
    releaseUrl: fallbackUrl,
    installerName: "",
    installerUrl: "",
    installerSize: 0,
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.status === 404) {
      return { ...base, status: "no_releases" };
    }
    if (!res.ok) {
      return { ...base, error: `GitHub API HTTP ${res.status}` };
    }

    const payload = (await res.json()) as {
      tag_name?: string;
      name?: string;
      body?: string;
      html_url?: string;
      assets?: GitHubReleaseAsset[];
    };

    const latestVersion = String(payload.tag_name || "").replace(/^[vV]/, "") || currentVersion;
    const updateAvailable = isNewerVersion(latestVersion, currentVersion);
    const asset = selectMasterAsset(payload.assets ?? []);

    return {
      status: updateAvailable ? "update_available" : "up_to_date",
      updateAvailable,
      currentVersion,
      latestVersion,
      releaseName: String(payload.name || `v${latestVersion}`),
      releaseNotes: String(payload.body || ""),
      releaseUrl: String(payload.html_url || fallbackUrl),
      installerName: asset?.name ?? "",
      installerUrl: asset?.browser_download_url ?? "",
      installerSize: asset?.size ?? 0,
    };
  } catch (err) {
    return {
      ...base,
      error: err instanceof Error ? err.message : "Could not reach GitHub Releases",
    };
  }
}
