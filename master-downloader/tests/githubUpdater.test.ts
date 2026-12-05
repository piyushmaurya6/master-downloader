import { afterEach, describe, expect, it, vi } from "vitest";
import {
  checkForAppUpdate,
  CURRENT_APP_VERSION,
  isNewerVersion,
  parseSemver,
  selectMasterAsset,
} from "../src/lib/githubUpdater";

describe("githubUpdater", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("parses and compares semantic versions accurately", () => {
    expect(parseSemver("v1.2.3")).toEqual([1, 2, 3]);
    expect(isNewerVersion("v1.2.0", "1.1.0")).toBe(true);
    expect(isNewerVersion("1.1.0", "1.1.0")).toBe(false);
    expect(isNewerVersion("1.0.9", "1.1.0")).toBe(false);
  });

  it("prefers Master_Downloader setup exe asset", () => {
    const picked = selectMasterAsset([
      { name: "FlowDL_1.0.0_x64-setup.exe", browser_download_url: "https://x/f.exe", size: 10 },
      { name: "Master_Downloader_x64-setup.exe", browser_download_url: "https://x/m.exe", size: 20 },
    ]);
    expect(picked?.name).toBe("Master_Downloader_x64-setup.exe");
  });

  it("handles mocked GitHub release responses and 404 safely", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        tag_name: "v9.9.0",
        name: "Suite v9.9.0",
        body: "Release notes",
        html_url: "https://github.com/piyushmaurya6/master-downloader/releases/tag/v9.9.0",
        assets: [
          {
            name: "Master_Downloader_x64-setup.exe",
            browser_download_url: "https://example.com/Master_Downloader_x64-setup.exe",
            size: 55000000,
          },
        ],
      }),
    } as Response);

    const upd = await checkForAppUpdate("piyushmaurya6/master-downloader", CURRENT_APP_VERSION);
    expect(upd.status).toBe("update_available");
    expect(upd.updateAvailable).toBe(true);
    expect(upd.latestVersion).toBe("9.9.0");
    expect(upd.installerName).toBe("Master_Downloader_x64-setup.exe");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: false,
      status: 404,
    } as Response);
    const none = await checkForAppUpdate();
    expect(none.status).toBe("no_releases");
    expect(none.updateAvailable).toBe(false);
  });
});
