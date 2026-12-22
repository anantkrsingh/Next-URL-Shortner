export const metricNames = {
  clicks: "Total clicks",
  timeline: "Daily click trend",
  country: "Country",
  device: "Device",
  referrer: "Referrer",
  registrations: "Completed registrations",
  enquiries: "Exhibitor enquiries",
} as const;

export type Metric = keyof typeof metricNames;
export const metrics = Object.keys(metricNames) as Metric[];

export function shareId(value: unknown) {
  return typeof value === "string" && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value)
    ? value
    : "";
}

export function sharePath(id: string) {
  return "/shared/analytics/" + id;
}
