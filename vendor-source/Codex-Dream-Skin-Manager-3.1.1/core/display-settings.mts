import path from "node:path";
import { ContractError, EMPTY_THEME_PARAMETERS, parseThemePatch, record } from "../contracts/manager.mjs";
import type { DisplaySettings, ThemeParameters } from "../contracts/manager.mjs";
import type { LocalTheme } from "./ports/platform.mjs";
import { jsonObject, optionalBytes, sha256 } from "./local-files.mjs";
import { durableJson, privateDirectory } from "./write-files.mjs";
import { editTheme } from "./theme-edit.mjs";
import { parameters } from "./theme-model.mjs";

const maximum = 16384;
const fileName = (state: string) => path.join(state, "display-parameters.json");
const writers = new Map<string, Promise<void>>();

export async function sharedDisplay(state: string): Promise<DisplaySettings & { bytes: Uint8Array | null; file: string }> {
  const file = fileName(state), bytes = await optionalBytes(file, state, maximum);
  const value = bytes ? jsonObject(bytes) : { schemaVersion: 1, parameters: {} };
  if (value.schemaVersion !== 1 || !record(value.parameters)) throw new ContractError("THEME_INVALID", "Invalid common display settings.");
  parseThemePatch({ parameters: value.parameters });
  return { parameters: { ...EMPTY_THEME_PARAMETERS, ...value.parameters } as ThemeParameters,
    revision: sha256([bytes ?? new TextEncoder().encode("shared-display/empty")]), bytes, file };
}
export function displayConfig(config: Record<string, unknown>, shared: ThemeParameters, platform: "windows" | "macos"): Record<string, unknown> {
  return config.parameterScope === "shared" ? editTheme(config, { parameters: shared }, platform) : config;
}
export function displayTheme(local: LocalTheme, settings: Awaited<ReturnType<typeof sharedDisplay>>, state: string, platform: "windows" | "macos"): LocalTheme {
  const originalConfig = local.originalConfig ?? local.config;
  if (originalConfig.parameterScope !== "shared") return local;
  return { ...local, originalConfig, config: displayConfig(originalConfig, settings.parameters, platform),
    revisionInputs: [...local.revisionInputs, new TextEncoder().encode("shared-display"), settings.bytes ?? new Uint8Array()],
    revisionFiles: [...local.revisionFiles, { file: settings.file, root: state, bytes: settings.bytes, maximum }] };
}
export async function saveSharedDisplay(state: string, patch: Partial<ThemeParameters>, expectedRevision: string, platform: "windows" | "macos"): Promise<DisplaySettings> {
  parseThemePatch({ parameters: patch });
  const previous = writers.get(state) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const tail = previous.then(() => gate);
  writers.set(state, tail);
  await previous;
  try {
    const current = await sharedDisplay(state);
    if (current.revision !== expectedRevision) throw new ContractError("THEME_CHANGED", "Common display settings changed; refresh before saving.");
    const base = editTheme({}, { parameters: current.parameters }, platform);
    const next = parameters(editTheme(base, { parameters: patch }, platform)).stored;
    await privateDirectory(state);
    await durableJson(current.file, state, { schemaVersion: 1, parameters: next });
    const saved = await sharedDisplay(state);
    return { revision: saved.revision, parameters: saved.parameters };
  } finally {
    release();
    if (writers.get(state) === tail) writers.delete(state);
  }
}
