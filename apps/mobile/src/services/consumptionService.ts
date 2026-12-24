import { USE_MOCK_DATA } from "../constants/config";
import { buildConsumption } from "../data/mockConsumption";
import { ConsumptionSummary, Period } from "../types/consumption.types";
import { api } from "./api";

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function getConsumption(period: Period, offset: number): Promise<ConsumptionSummary> {
  if (USE_MOCK_DATA) {
    await delay(250);
    return buildConsumption(period, offset);
  }
  return api.get<ConsumptionSummary>(`/api/account/consumption?period=${period}&offset=${offset}`);
}
