import { Info, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { DataErrorSummary } from "@/lib/data-errors";
import { cn } from "@/lib/utils";

interface DataErrorsBannerProps {
  summary: DataErrorSummary;
  onViewDetails: () => void;
}

export function DataErrorsBanner({
  summary,
  onViewDetails,
}: DataErrorsBannerProps) {
  const { droppedRows, unreadableValues, affectsReadiness, affectsSizing } =
    summary;

  if (droppedRows === 0 && unreadableValues === 0) {
    return null;
  }

  const counts = [
    droppedRows > 0 &&
      `${droppedRows} ${droppedRows === 1 ? "row was" : "rows were"} left out`,
    unreadableValues > 0 &&
      `${unreadableValues} ${unreadableValues === 1 ? "value" : "values"} couldn't be read`,
  ].filter(Boolean);
  const affectedAreas = [
    affectsReadiness && "readiness",
    affectsSizing && "sizing",
  ].filter(Boolean);
  const affectsResults = affectedAreas.length > 0;
  const Icon = affectsResults ? TriangleAlert : Info;

  return (
    <Alert
      role="status"
      className={cn(
        "motion-safe:animate-in motion-safe:fade-in border-l-4 duration-300",
        affectsResults
          ? "border-l-warning/30 bg-warning/5"
          : "border-l-muted-foreground/30 bg-muted/40",
      )}
    >
      <Icon
        className={cn(
          "!size-5",
          affectsResults ? "text-warning" : "text-muted-foreground",
        )}
        aria-hidden="true"
      />
      <AlertTitle>Some data couldn't be read</AlertTitle>
      <AlertDescription>
        <p>
          {counts.join(" and ")}.{" "}
          {affectsResults
            ? `This could affect the ${affectedAreas.join(" and ")} results.`
            : "This doesn't affect the readiness or sizing results."}
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-2"
          onClick={onViewDetails}
        >
          View details
        </Button>
      </AlertDescription>
    </Alert>
  );
}
