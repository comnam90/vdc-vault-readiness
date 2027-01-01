import type { DataError } from "@/types/domain";

type Section = DataError["section"];

export interface DataErrorGroup {
  kind: DataError["kind"];
  field: string;
  reason: string;
  items: { rowIndex: number; label: string }[];
}

export interface DataErrorSection {
  section: Section;
  label: string;
  groups: DataErrorGroup[];
}

export interface DataErrorSummary {
  droppedRows: number;
  unreadableValues: number;
  droppedJobs: number;
  /** An error could hide a validation finding. */
  affectsReadiness: boolean;
  /** An error could change the sizing inputs. */
  affectsSizing: boolean;
  sections: DataErrorSection[];
}

const SECTION_LABELS: Record<Section, string> = {
  backupServer: "Backup servers",
  securitySummary: "Security summary",
  jobInfo: "Jobs",
  Licenses: "Licenses",
  jobSessionSummaryByJob: "Job sessions",
  jobSummary: "Job type summary",
  sobr: "Scale-out repositories",
  capextents: "Capacity tier extents",
  archextents: "Archive tier extents",
  extents: "Performance tier extents",
  repos: "Repositories",
};

/** What each error can affect. Anything not listed affects neither. */
const IMPACT: Record<
  "readiness" | "sizing",
  { droppedRows: Section[]; unreadableValues: `${Section}.${string}`[] }
> = {
  readiness: {
    droppedRows: [
      "jobInfo",
      "jobSummary",
      "backupServer",
      "securitySummary",
      "Licenses",
      "sobr",
      "capextents",
      "archextents",
    ],
    unreadableValues: [
      "jobInfo.RetainDays",
      "capextents.MovePeriodDays",
      "archextents.OffloadPeriod",
    ],
  },
  sizing: {
    droppedRows: ["jobInfo", "jobSessionSummaryByJob", "archextents"],
    unreadableValues: [
      "jobInfo.SourceSizeGB",
      "jobInfo.RetainDays",
      "jobSessionSummaryByJob.AvgChangeRate",
      "archextents.OffloadPeriod",
    ],
  },
};

const isDroppedRow = (error: DataError): boolean =>
  error.kind === "dropped-row";

function affects(area: keyof typeof IMPACT, error: DataError): boolean {
  const { droppedRows, unreadableValues } = IMPACT[area];
  return isDroppedRow(error)
    ? droppedRows.includes(error.section)
    : unreadableValues.includes(`${error.section}.${error.field}`);
}

/** Everything the dashboard needs to know about an export's data errors. */
export function summarizeDataErrors(errors: DataError[]): DataErrorSummary {
  const dropped = errors.filter(isDroppedRow);
  const unreadable = errors.filter((error) => !isDroppedRow(error));

  return {
    droppedRows: dropped.length,
    unreadableValues: unreadable.length,
    droppedJobs: dropped.filter((error) => error.section === "jobInfo").length,
    affectsReadiness: errors.some((error) => affects("readiness", error)),
    affectsSizing: errors.some((error) => affects("sizing", error)),
    sections: groupBySection([...dropped, ...unreadable]),
  };
}

function groupBySection(errors: DataError[]): DataErrorSection[] {
  const sections = new Map<Section, DataErrorSection>();

  for (const { section, kind, field, reason, rowIndex, itemName } of errors) {
    let entry = sections.get(section);
    if (!entry) {
      entry = { section, label: SECTION_LABELS[section], groups: [] };
      sections.set(section, entry);
    }

    let group = entry.groups.find(
      (g) => g.kind === kind && g.field === field && g.reason === reason,
    );
    if (!group) {
      group = { kind, field, reason, items: [] };
      entry.groups.push(group);
    }

    group.items.push({ rowIndex, label: itemName ?? `Row ${rowIndex + 1}` });
  }

  return [...sections.values()];
}
