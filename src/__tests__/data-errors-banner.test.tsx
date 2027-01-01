import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { DataErrorsBanner } from "@/components/dashboard/data-errors-banner";
import { summarizeDataErrors } from "@/lib/data-errors";
import type { DataError } from "@/types/domain";
import { makeDataError } from "./fixtures";

const SOURCE_SIZE = makeDataError({
  kind: "unreadable-value",
  field: "SourceSizeGB",
});
const LICENSE = makeDataError({ section: "Licenses", field: "Status" });
const FREE_SPACE = makeDataError({
  kind: "unreadable-value",
  section: "repos",
  field: "FreeSpace",
});

function renderBanner(errors: DataError[], onViewDetails = vi.fn()) {
  return render(
    <DataErrorsBanner
      summary={summarizeDataErrors(errors)}
      onViewDetails={onViewDetails}
    />,
  );
}

describe("DataErrorsBanner", () => {
  it("renders nothing when there are no data errors", () => {
    const { container } = renderBanner([]);
    expect(container).toBeEmptyDOMElement();
  });

  it("gives both counts", () => {
    renderBanner([makeDataError(), SOURCE_SIZE, FREE_SPACE]);
    expect(screen.getByRole("status")).toHaveTextContent(
      "1 row was left out and 2 values couldn't be read.",
    );
  });

  it("leaves out a count of zero", () => {
    renderBanner([makeDataError(), makeDataError({ rowIndex: 1 })]);
    expect(screen.getByRole("status")).toHaveTextContent(
      "2 rows were left out.",
    );
    expect(screen.getByRole("status")).not.toHaveTextContent("value");
  });

  it.each([
    ["readiness and sizing", [makeDataError()]],
    ["readiness", [LICENSE]],
    ["sizing", [SOURCE_SIZE]],
  ])("is amber and says %s may be affected", (area, errors) => {
    renderBanner(errors);
    const banner = screen.getByRole("status");
    expect(banner).toHaveTextContent(`This could affect the ${area} results.`);
    expect(banner).toHaveClass("border-l-warning/30");
  });

  it("is neutral when neither readiness nor sizing is affected", () => {
    renderBanner([FREE_SPACE]);
    const banner = screen.getByRole("status");
    expect(banner).toHaveTextContent(
      "This doesn't affect the readiness or sizing results.",
    );
    expect(banner).not.toHaveClass("border-l-warning/30");
  });

  it("calls onViewDetails from the View details button", () => {
    const onViewDetails = vi.fn();
    renderBanner([makeDataError()], onViewDetails);
    fireEvent.click(screen.getByRole("button", { name: "View details" }));
    expect(onViewDetails).toHaveBeenCalledOnce();
  });
});
