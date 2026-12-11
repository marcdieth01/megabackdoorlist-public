export type Conversion = "in_plan" | "in_service" | "both" | "unknown" | "not_available";
export type YesNo = "yes" | "no" | "unknown";
export type Mbdr = "yes" | "no" | "unclear";

export interface Source {
  url: string;
  label: string;
  kind: "official" | "third_party" | "user_reported";
  note?: string;
}

export interface Entry {
  slug: string;
  name: string;
  industry: string;
  after_tax: YesNo;
  mbdr: Mbdr;
  conversion: Conversion;
  notes: string;
  last_verified: string; // YYYY-MM-DD
  sources: Source[];
}

export const CONVERSION_LABEL: Record<Conversion, string> = {
  in_plan: "In-plan Roth conversion",
  in_service: "In-service withdrawal",
  both: "Both",
  unknown: "Not stated",
  not_available: "Not offered",
};

export const SOURCE_KIND_LABEL: Record<Source["kind"], string> = {
  official: "Official plan document or employer page",
  third_party: "Third-party article",
  user_reported: "User-reported (forum)",
};
