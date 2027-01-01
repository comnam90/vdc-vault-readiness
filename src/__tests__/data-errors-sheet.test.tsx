import { render, screen, within } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { DataErrorsSheet } from "@/components/dashboard/data-errors-sheet";
import { summarizeDataErrors } from "@/lib/data-errors";
import type { DataError } from "@/types/domain";
import { makeDataError } from "./fixtures";

function renderSheet(errors: DataError[], open = true) {
  render(
    <DataErrorsSheet
      sections={summarizeDataErrors(errors).sections}
      open={open}
      onOpenChange={vi.fn()}
    />,
  );
}

describe("DataErrorsSheet", () => {
  it("is hidden when closed", () => {
    renderSheet([makeDataError()], false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("says how to fix the data", () => {
    renderSheet([makeDataError()]);
    expect(
      screen.getByText(
        "Check these items in VBR, then re-export with the latest veeam-healthcheck.",
      ),
    ).toBeInTheDocument();
  });

  it("states each field and reason once and lists every affected item", () => {
    renderSheet([
      makeDataError({ rowIndex: 3, itemName: "Job-04" }),
      makeDataError({ rowIndex: 12 }),
    ]);

    const jobs = screen.getByRole("region", { name: "Jobs" });
    expect(within(jobs).getAllByText("RepoName")).toHaveLength(1);
    expect(within(jobs).getAllByText("Missing required RepoName")).toHaveLength(
      1,
    );
    expect(
      within(jobs)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["Job-04", "Row 13"]);
  });

  it("separates sections and tells dropped rows from unreadable values", () => {
    renderSheet([
      makeDataError(),
      makeDataError({
        kind: "unreadable-value",
        section: "repos",
        field: "FreeSpace",
      }),
    ]);

    expect(screen.getByRole("region", { name: "Jobs" })).toHaveTextContent(
      "Left out",
    );
    expect(
      screen.getByRole("region", { name: "Repositories" }),
    ).toHaveTextContent("Value ignored");
  });

  it("doesn't show the internal field name for a malformed row", () => {
    renderSheet([
      makeDataError({ field: "_row", reason: "Invalid row: not an object" }),
    ]);
    expect(screen.queryByText("_row")).not.toBeInTheDocument();
    expect(screen.getByText("Invalid row: not an object")).toBeInTheDocument();
  });
});
