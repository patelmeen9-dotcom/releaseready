import type { Settings, StoreData } from "../types";

export function updateSettings(data: StoreData, patch: Partial<Settings>): StoreData {
  return { ...data, settings: { ...data.settings, ...patch } };
}

export function markNotificationsRead(data: StoreData, ids: string[]): StoreData {
  const merged = Array.from(new Set([...data.settings.readNotificationIds, ...ids]));
  return { ...data, settings: { ...data.settings, readNotificationIds: merged } };
}
