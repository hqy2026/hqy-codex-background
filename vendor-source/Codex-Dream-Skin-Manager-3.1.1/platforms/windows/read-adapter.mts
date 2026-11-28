import { powerShellArgs } from "./powershell.mjs";
import path from "node:path";
import { ContractError, record } from "../../contracts/manager.mjs";
import type { ThemeRef } from "../../contracts/manager.mjs";
import { safePath } from "../../core/local-files.mjs";
import type { PlatformPort, PlatformStatus, ThemeInventory } from "../../core/ports/platform.mjs";
import { existingTheme, readVersion, scanLibrary } from "../local-library.mjs";
import { readProcess } from "../read-process.mjs";

export class WindowsReadAdapter implements PlatformPort {
  readonly name = "windows";
  private readonly skillRoot: string;
  constructor(private readonly applicationRoot: string, private readonly stateRoot: string) {
    this.skillRoot = path.join(applicationRoot, "windows");
  }
  applicationVersion(): Promise<string | null> { return readVersion(path.join(this.skillRoot, "VERSION"), this.skillRoot); }

  async inventory(): Promise<ThemeInventory> {
    const result = await scanLibrary(path.join(this.stateRoot, "themes"), () => "saved", () => 2000, true);
    result.themes = result.themes.filter(theme => !theme.ref.id.startsWith("preset-"));
    return result;
  }

  async status(): Promise<PlatformStatus> {
    const script = path.join(this.skillRoot, "scripts", "platform-theme.ps1");
    await safePath(script, this.skillRoot);
    const systemRoot = process.env.SystemRoot;
    if (!systemRoot || !path.isAbsolute(systemRoot)) throw new ContractError("BACKEND_UNAVAILABLE", "Windows system directory is unavailable.");
    const executable = path.join(systemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
    const value = await readProcess(executable, await powerShellArgs(this.applicationRoot, script, ["-Action", "Status", "-SkillRoot", this.skillRoot, "-StateRoot", this.stateRoot]));
    const health: PlatformStatus["health"] = (value.statusKind === "running" || value.statusKind === "paused") && value.isRunning === true ? "healthy"
      : value.statusKind === "stopped" || value.statusKind === "paused" ? "stopped"
      : value.statusKind === "stale" ? "stale" : value.statusKind === "mismatch" ? "mismatch"
      : value.statusKind === "degraded" ? "degraded" : "unknown";
    if (!record(value) || typeof value.isPaused !== "boolean" || typeof value.statusKind !== "string") {
      throw new ContractError("BACKEND_UNAVAILABLE", "Invalid Windows status contract.");
    }
    return { activeId: typeof value.activeThemeId === "string" && value.activeThemeId ? value.activeThemeId : null,
      paused: value.isPaused, health, appliedId: typeof value.appliedThemeId === "string" && value.appliedThemeId ? value.appliedThemeId : null,
      busy: value.statusKind === "starting" || value.statusKind === "applying", diagnostics: health === "unknown"
        ? [{ code: "ENGINE_UNINSPECTED", message: "The process status is inconclusive." }] : [] };
  }
  async resolveActive(id: string): Promise<ThemeRef | null> {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(id)) return null;
    return await existingTheme(path.join(this.stateRoot, "themes"), id, "saved", true) ? { source: "saved", id } : null;
  }
  async verifiedSessionId(): Promise<string | null> {
    const script = path.join(this.skillRoot, "scripts", "manager-platform.ps1");
    const systemRoot = process.env.SystemRoot;
    if (!systemRoot || !path.isAbsolute(systemRoot)) return null;
    const value = await readProcess(path.join(systemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe"),
      await powerShellArgs(this.applicationRoot, script, ["-Action", "Probe", "-ApplicationRoot", this.applicationRoot]));
    return value.startRequired === false && typeof value.runtimeSessionId === "string" && /^[a-f0-9]{64}$/.test(value.runtimeSessionId)
      ? value.runtimeSessionId : null;
  }
}
