import { invoke } from "@tauri-apps/api/core";
import { canInvokeTauri } from "./can-invoke-tauri";

export type SpanishCardText = {
  name: string;
  lore: string;
  pendulum_effect?: string;
};

export async function fetchSpanishNameAndLore(title: string): Promise<SpanishCardText | undefined> {
  if (!canInvokeTauri()) return undefined;

  const res = await invoke<SpanishCardText | null>("fetch_spanish_name_and_lore", { title });
  if (typeof res === "string") {
    throw new Error(res);
  }
  console.log({ res });
  return res ?? undefined;
}
