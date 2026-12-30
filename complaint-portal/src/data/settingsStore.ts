import { apiRequest } from "../services/api";
import { createStore } from "../utils/createStore";
import type { SlaTargets } from "./slaStore";
import { showProblem } from "./problemStore";

export interface PortalSettings {
  sla: SlaTargets;
  /** Cubic metres lost per hour, by type of leak. */
  leakRates: Record<string, number>;
  /** Kwacha per cubic metre. */
  tariff: number;
  branches: string[];
}

export const settingsStore = createStore<PortalSettings>({
  sla: { Critical: 24, High: 48, Medium: 120, Low: 240 },
  leakRates: {},
  tariff: 0,
  branches: [],
});

export async function saveSettings(changes: Partial<PortalSettings>): Promise<boolean> {
  try {
    const { settings } = await apiRequest<{ settings: PortalSettings }>("/settings", {
      method: "PUT",
      body: JSON.stringify(changes),
    });
    settingsStore.set(settings);
    return true;
  } catch (error) {
    showProblem(error);
    return false;
  }
}
