import { describe, it, expect } from "vitest";
import { summarizeDataErrors } from "@/lib/data-errors";
import type { DataError } from "@/types/domain";
import { makeDataError } from "./fixtures";

const dropped = (section: DataError["section"]) =>
  makeDataError({ kind: "dropped-row", section });
const unreadable = (section: DataError["section"], field: string) =>
  makeDataError({ kind: "unreadable-value", section, field });

describe("summarizeDataErrors", () => {
  it("reports nothing for an export with no data errors", () => {
    expect(summarizeDataErrors([])).toEqual({
      droppedRows: 0,
      unreadableValues: 0,
      droppedJobs: 0,
      affectsReadiness: false,
      affectsSizing: false,
      sections: [],
    });
  });

  describe("impact", () => {
    // Expected values are the impact table in issue #103.
    it.each<[DataError["section"], boolean, boolean]>([
      ["jobInfo", true, true],
      ["jobSummary", true, false],
      ["backupServer", true, false],
      ["securitySummary", true, false],
      ["Licenses", true, false],
      ["sobr", true, false],
      ["capextents", true, false],
      ["archextents", true, true],
      ["jobSessionSummaryByJob", false, true],
      ["repos", false, false],
      ["extents", false, false],
    ])(
      "dropped %s row: readiness %s, sizing %s",
      (section, affectsReadiness, affectsSizing) => {
        expect(summarizeDataErrors([dropped(section)])).toMatchObject({
          affectsReadiness,
          affectsSizing,
        });
      },
    );

    it.each<[DataError["section"], string, boolean, boolean]>([
      ["jobInfo", "RetainDays", true, true],
      ["jobInfo", "SourceSizeGB", false, true],
      ["jobInfo", "OnDiskGB", false, false],
      ["capextents", "MovePeriodDays", true, false],
      ["capextents", "ImmutablePeriod", false, false],
      ["archextents", "OffloadPeriod", true, true],
      ["jobSessionSummaryByJob", "AvgChangeRate", false, true],
      ["jobSessionSummaryByJob", "SuccessRate", false, false],
      ["repos", "FreeSpace", false, false],
    ])(
      "unreadable %s.%s: readiness %s, sizing %s",
      (section, field, affectsReadiness, affectsSizing) => {
        expect(summarizeDataErrors([unreadable(section, field)])).toMatchObject(
          { affectsReadiness, affectsSizing },
        );
      },
    );

    it("combines the impact of every error", () => {
      expect(
        summarizeDataErrors([
          dropped("repos"),
          dropped("Licenses"),
          unreadable("jobInfo", "SourceSizeGB"),
        ]),
      ).toMatchObject({ affectsReadiness: true, affectsSizing: true });
    });
  });

  it("counts dropped rows, unreadable values and dropped jobs", () => {
    expect(
      summarizeDataErrors([
        dropped("jobInfo"),
        dropped("jobInfo"),
        dropped("repos"),
        unreadable("jobInfo", "RetainDays"),
      ]),
    ).toMatchObject({ droppedRows: 3, unreadableValues: 1, droppedJobs: 2 });
  });

  describe("sections", () => {
    it("groups items that share a section, field and reason", () => {
      const { sections } = summarizeDataErrors([
        makeDataError({ rowIndex: 3, itemName: "Job-04" }),
        makeDataError({ rowIndex: 12 }),
        makeDataError({ rowIndex: 5, field: "JobType", reason: "Other" }),
      ]);

      expect(sections).toEqual([
        {
          section: "jobInfo",
          label: "Jobs",
          groups: [
            {
              kind: "dropped-row",
              field: "RepoName",
              reason: "Missing required RepoName",
              items: [
                { rowIndex: 3, label: "Job-04" },
                { rowIndex: 12, label: "Row 13" },
              ],
            },
            {
              kind: "dropped-row",
              field: "JobType",
              reason: "Other",
              items: [{ rowIndex: 5, label: "Row 6" }],
            },
          ],
        },
      ]);
    });

    it("lists dropped rows before unreadable values", () => {
      const { sections } = summarizeDataErrors([
        unreadable("jobInfo", "RetainDays"),
        dropped("jobInfo"),
      ]);

      expect(sections[0].groups.map((g) => g.kind)).toEqual([
        "dropped-row",
        "unreadable-value",
      ]);
    });

    it("gives every section a friendly name", () => {
      const { sections } = summarizeDataErrors([
        dropped("capextents"),
        dropped("jobSessionSummaryByJob"),
        dropped("sobr"),
      ]);

      expect(sections.map((s) => s.label)).toEqual([
        "Capacity tier extents",
        "Job sessions",
        "Scale-out repositories",
      ]);
    });
  });
});
