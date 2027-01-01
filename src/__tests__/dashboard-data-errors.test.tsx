import { render, screen, fireEvent, act, within } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { analyzeHealthcheck } from "@/lib/pipeline";
import type { DataError } from "@/types/domain";
import type { HealthcheckRoot } from "@/types/healthcheck";
import replicasPluginsSample from "../../veeam-healthcheck.v13.1-replicas-plugins.example.json";
import {
  ALL_PASS_VALIDATIONS,
  MIXED_VALIDATIONS,
  MOCK_DATA,
  makeDataError,
} from "./fixtures";

const SOURCE_SIZE = makeDataError({
  kind: "unreadable-value",
  field: "SourceSizeGB",
});

function renderDashboard(
  dataErrors: DataError[],
  validations = ALL_PASS_VALIDATIONS,
) {
  render(
    <DashboardView
      data={{ ...MOCK_DATA, dataErrors }}
      validations={validations}
      onReset={vi.fn()}
    />,
  );
}

const queryBanner = () => screen.queryByText("Some data couldn't be read");

describe("DashboardView with data errors", () => {
  it("looks as before when there are none", () => {
    renderDashboard([]);

    expect(queryBanner()).not.toBeInTheDocument();
    expect(screen.getByText("Ready")).toBeInTheDocument();
    expect(screen.getByText("All Systems Ready")).toBeInTheDocument();
    expect(screen.queryByText(/couldn't be read/)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/on the data we could read/),
    ).not.toBeInTheDocument();
  });

  it("shows Incomplete data instead of an all-clear for a dropped job", () => {
    renderDashboard([makeDataError()]);

    expect(screen.getByText("Incomplete data")).toHaveClass("text-warning");
    expect(screen.queryByText("Ready")).not.toBeInTheDocument();
    const total = ALL_PASS_VALIDATIONS.length;
    expect(
      screen.getByText(
        `${total} of ${total} checks passed on the data we could read`,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("All Systems Ready")).not.toBeInTheDocument();
    expect(screen.getByTestId("passing-checks")).toBeInTheDocument();
    expect(screen.getByText("1 more couldn't be read")).toBeInTheDocument();
  });

  it("shows Incomplete data for an unreadable RetainDays", () => {
    renderDashboard([
      makeDataError({ kind: "unreadable-value", field: "RetainDays" }),
    ]);

    expect(screen.getByText("Incomplete data")).toBeInTheDocument();
    expect(screen.queryByText(/more couldn't be read/)).not.toBeInTheDocument();
  });

  it("still shows Action Required when a rule fails, plus the banner", () => {
    renderDashboard([makeDataError()], MIXED_VALIDATIONS);

    expect(screen.getByText("Action Required")).toBeInTheDocument();
    expect(screen.queryByText("Incomplete data")).not.toBeInTheDocument();
    expect(queryBanner()).toBeInTheDocument();
  });

  it("keeps Ready and the celebration when only sizing is affected", () => {
    renderDashboard([SOURCE_SIZE]);

    expect(queryBanner()).toBeInTheDocument();
    expect(screen.getByText("Ready")).toBeInTheDocument();
    expect(screen.getByText("All Systems Ready")).toBeInTheDocument();
  });

  it("keeps the banner on every tab", async () => {
    renderDashboard([makeDataError()]);

    for (const name of ["Job Details", "Sizing", "Repositories"]) {
      const tab = screen.getByRole("tab", { name });
      await act(async () => {
        fireEvent.mouseDown(tab);
      });
      expect(tab).toHaveAttribute("aria-selected", "true");
      expect(queryBanner()).toBeInTheDocument();
    }
  });

  it("surfaces Job-14 from the replicas and plug-ins sample", () => {
    const { data, validations } = analyzeHealthcheck(
      replicasPluginsSample as HealthcheckRoot,
    );
    render(
      <DashboardView data={data} validations={validations} onReset={vi.fn()} />,
    );

    expect(screen.getByText("19")).toBeInTheDocument();
    expect(screen.getByText("1 more couldn't be read")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "View details" }));

    const jobs = within(screen.getByRole("dialog")).getByRole("region", {
      name: "Jobs",
    });
    expect(jobs).toHaveTextContent("Missing required RepoName");
    expect(within(jobs).getByText("Job-14")).toBeInTheDocument();
  });

  it("never shows the raw cell value", () => {
    const root = structuredClone(replicasPluginsSample) as HealthcheckRoot;
    const { Headers, Rows } = root.Sections.jobInfo!;
    Rows[0][Headers.indexOf("RetainDays")] = "RAW-CELL";
    const { data, validations } = analyzeHealthcheck(root);
    render(
      <DashboardView data={data} validations={validations} onReset={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "View details" }));

    expect(screen.getByText("Invalid numeric value")).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("RAW-CELL");
  });
});
