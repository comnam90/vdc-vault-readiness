import { useMemo, useState } from "react";
import { buildCalculatorSummary } from "@/lib/calculator-aggregator";
import { CheckCircle2, TriangleAlert, XCircle } from "lucide-react";
import type { NormalizedDataset } from "@/types/domain";
import type { ValidationResult } from "@/types/validation";
import {
  CARD_LABEL,
  DEFAULT_IMMUTABILITY_DAYS,
  MINIMUM_RETENTION_DAYS,
  MINIMUM_VBR_VERSION,
} from "@/lib/constants";
import { summarizeDataErrors } from "@/lib/data-errors";
import { enrichJobs } from "@/lib/enrich-jobs";
import {
  getBlockerValidations,
  getNoteValidations,
  getPassingValidations,
} from "@/lib/validation-selectors";
import { isVersionAtLeast } from "@/lib/version-compare";
import { useSettings } from "@/hooks/use-settings";
import { useCalculatorApi } from "@/hooks/use-calculator-api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CalculatorInputs,
  type GfsState,
} from "@/components/dashboard/calculator-inputs";
import { BlockersList } from "./blockers-list";
import { DataErrorsBanner } from "./data-errors-banner";
import { DataErrorsSheet } from "./data-errors-sheet";
import { JobTable } from "./job-table";
import { NotesPanel } from "./notes-panel";
import { PassingChecksList } from "./passing-checks-list";
import { JobsCharts } from "./jobs-charts";
import { RepositoriesTab } from "./repositories-tab";
import { SiteHeader } from "./site-header";
import { SuccessCelebration } from "./success-celebration";
import { cn } from "@/lib/utils";

const SUMMARY_CARD =
  "motion-safe:animate-in motion-safe:fade-in fill-mode-backwards ease-[var(--ease-out)] border-b-4 shadow-sm transition-shadow duration-300 hover:shadow-md";

interface DashboardViewProps {
  data: NormalizedDataset;
  validations: ValidationResult[];
  onReset: () => void;
}

export function DashboardView({
  data,
  validations,
  onReset,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [dataErrorsOpen, setDataErrorsOpen] = useState(false);
  const [excludedJobNames, setExcludedJobNames] = useState<Set<string>>(
    new Set(),
  );
  const { settings } = useSettings();
  const [immutabilityDays, setImmutabilityDays] = useState(
    DEFAULT_IMMUTABILITY_DAYS,
  );
  const [retentionDays, setRetentionDays] = useState(() => {
    const s = buildCalculatorSummary(
      data.jobInfo,
      data.jobSessionSummary,
      new Set(),
      settings,
    );
    return s.maxRetentionDays ?? MINIMUM_RETENTION_DAYS;
  });
  const [gfs, setGfs] = useState<GfsState>(() => {
    const s = buildCalculatorSummary(
      data.jobInfo,
      data.jobSessionSummary,
      new Set(),
      settings,
    );
    return { weekly: s.gfsWeekly, monthly: s.gfsMonthly, yearly: s.gfsYearly };
  });
  const [isRetentionOverridden, setIsRetentionOverridden] = useState(false);
  const [isGfsOverridden, setIsGfsOverridden] = useState(false);
  const {
    result: calcResult,
    upgradeResult: calcUpgradeResult,
    growthSeries: calcGrowthSeries,
    upgradeGrowthSeries: calcUpgradeGrowthSeries,
    upgradeGrowthLoading: calcUpgradeGrowthLoading,
    upgradeGrowthError: calcUpgradeGrowthError,
    error: calcError,
    loading: calcLoading,
    hasConsented,
    grantConsent,
    calculate,
    generateUpgradeGrowth,
  } = useCalculatorApi({
    data,
    excludedJobNames,
    settings,
    immutabilityDays,
    retentionDays,
    gfsWeekly: gfs.weekly,
    gfsMonthly: gfs.monthly,
    gfsYearly: gfs.yearly,
  });
  const enrichedJobs = useMemo(
    () => enrichJobs(data.jobInfo, data.jobSessionSummary),
    [data.jobInfo, data.jobSessionSummary],
  );
  const dataErrorSummary = useMemo(
    () => summarizeDataErrors(data.dataErrors),
    [data.dataErrors],
  );
  const backupServers = data.backupServer ?? [];
  const knownVersions = backupServers
    .map((server) => server?.Version)
    .filter((v): v is string => Boolean(v));

  const version =
    knownVersions.length > 0
      ? knownVersions.reduce((oldest, current) =>
          isVersionAtLeast(oldest, current) ? current : oldest,
        )
      : "Unknown";

  const versionOk =
    knownVersions.length > 0 &&
    backupServers.every(
      (server) =>
        !!server?.Version &&
        isVersionAtLeast(server.Version, MINIMUM_VBR_VERSION),
    );
  const totalJobs = data.jobInfo.length;
  const hasFail = validations.some((v) => v.status === "fail");
  const isIncomplete = !hasFail && dataErrorSummary.affectsReadiness;
  const allChecksPass =
    !isIncomplete && validations.every((v) => v.status === "pass");
  const blockers = getBlockerValidations(validations);
  const notes = getNoteValidations(validations);
  const hasBlockers = blockers.length > 0;

  return (
    <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 mx-auto w-full max-w-5xl space-y-6 p-6 duration-400 ease-[var(--ease-out)]">
      <SiteHeader onReset={onReset} />

      <Separator />

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card
          className={cn(
            SUMMARY_CARD,
            versionOk
              ? "border-b-primary bg-card-tint-success"
              : "border-b-destructive bg-card-tint-destructive",
          )}
        >
          <CardHeader className="pb-2">
            <CardDescription className={CARD_LABEL}>
              VBR Version
            </CardDescription>
            <CardTitle
              className={cn(
                "font-mono text-2xl font-semibold",
                versionOk ? "text-primary" : "text-destructive",
              )}
            >
              {version}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs">
              {versionOk
                ? `Meets ${MINIMUM_VBR_VERSION}+ requirement`
                : `Requires ${MINIMUM_VBR_VERSION}+`}
            </p>
          </CardContent>
        </Card>

        <Card
          className={cn(
            SUMMARY_CARD,
            "border-b-muted-foreground bg-card-tint-neutral delay-100",
          )}
        >
          <CardHeader className="pb-2">
            <CardDescription className={CARD_LABEL}>Total Jobs</CardDescription>
            <CardTitle className="font-mono text-2xl font-semibold">
              {totalJobs}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs">
              {data.jobInfo.filter((j) => j.Encrypted).length} encrypted,{" "}
              {data.jobInfo.filter((j) => !j.Encrypted).length} unencrypted
            </p>
            {dataErrorSummary.droppedJobs > 0 && (
              <p className="text-warning text-xs">
                {dataErrorSummary.droppedJobs} more couldn't be read
              </p>
            )}
          </CardContent>
        </Card>

        <Card
          className={cn(
            SUMMARY_CARD,
            "delay-200",
            hasFail
              ? "border-b-destructive bg-card-tint-destructive"
              : isIncomplete
                ? "border-b-warning bg-warning/5"
                : "border-b-primary bg-card-tint-success",
            allChecksPass && "ring-primary/20 ring-2",
          )}
        >
          <CardHeader className="pb-2">
            <CardDescription className={CARD_LABEL}>Readiness</CardDescription>
            <CardTitle className="flex items-center gap-2 text-2xl font-semibold">
              {hasFail ? (
                <>
                  <XCircle className="text-destructive size-5" />
                  <span className="text-destructive">Action Required</span>
                </>
              ) : isIncomplete ? (
                <>
                  <TriangleAlert
                    className="text-warning size-5"
                    aria-hidden="true"
                  />
                  <span className="text-warning">Incomplete data</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="text-primary size-5" />
                  <span className="text-primary">Ready</span>
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs">
              {validations.filter((v) => v.status === "pass").length} of{" "}
              {validations.length} checks passed
              {isIncomplete && " on the data we could read"}
            </p>
          </CardContent>
        </Card>
      </div>

      <DataErrorsBanner
        summary={dataErrorSummary}
        onViewDetails={() => setDataErrorsOpen(true)}
      />
      <DataErrorsSheet
        sections={dataErrorSummary.sections}
        open={dataErrorsOpen}
        onOpenChange={setDataErrorsOpen}
      />

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList variant="line" className="w-full">
          <TabsTrigger className="after:bg-primary" value="overview">
            Overview
          </TabsTrigger>
          <TabsTrigger className="after:bg-primary" value="jobs">
            Job Details
          </TabsTrigger>
          <TabsTrigger className="after:bg-primary" value="sizing">
            Sizing
          </TabsTrigger>
          <TabsTrigger className="after:bg-primary" value="repositories">
            Repositories
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="overview"
          className="motion-safe:data-[state=active]:animate-in motion-safe:data-[state=active]:fade-in mt-4 space-y-6 motion-safe:data-[state=active]:duration-150"
        >
          {hasBlockers ? (
            <>
              <BlockersList blockers={blockers} />
              <NotesPanel
                validations={validations}
                precedingItemsCount={blockers.length}
              />
              <PassingChecksList
                validations={validations}
                precedingItemsCount={blockers.length + notes.length}
              />
            </>
          ) : (
            <>
              <NotesPanel validations={validations} />
              {isIncomplete ? (
                <PassingChecksList
                  validations={validations}
                  precedingItemsCount={notes.length}
                />
              ) : (
                <SuccessCelebration
                  checksCount={getPassingValidations(validations).length}
                  onViewDetails={() => setActiveTab("jobs")}
                />
              )}
            </>
          )}
        </TabsContent>

        <TabsContent
          value="jobs"
          className="motion-safe:data-[state=active]:animate-in motion-safe:data-[state=active]:fade-in mt-4 motion-safe:data-[state=active]:duration-150"
        >
          <div className="space-y-6">
            <JobsCharts jobs={enrichedJobs} />
            <JobTable
              jobs={enrichedJobs}
              excludedJobNames={excludedJobNames}
              onExcludedChange={setExcludedJobNames}
            />
          </div>
        </TabsContent>

        <TabsContent
          value="sizing"
          className="motion-safe:data-[state=active]:animate-in motion-safe:data-[state=active]:fade-in mt-4 motion-safe:data-[state=active]:duration-150"
        >
          <CalculatorInputs
            data={data}
            excludedJobNames={excludedJobNames}
            result={calcResult}
            upgradeResult={calcUpgradeResult}
            growthSeries={calcGrowthSeries}
            error={calcError}
            loading={calcLoading}
            hasConsented={hasConsented}
            immutabilityDays={immutabilityDays}
            retentionDays={retentionDays}
            gfs={gfs}
            onImmutabilityDaysChange={setImmutabilityDays}
            onRetentionDaysChange={(v) => {
              setRetentionDays(v);
              setIsRetentionOverridden(true);
            }}
            onGfsChange={(v) => {
              setGfs(v);
              setIsGfsOverridden(true);
            }}
            isRetentionOverridden={isRetentionOverridden}
            isGfsOverridden={isGfsOverridden}
            onRetentionReset={(v) => {
              setRetentionDays(v);
              setIsRetentionOverridden(false);
            }}
            onGfsReset={(v) => {
              setGfs(v);
              setIsGfsOverridden(false);
            }}
            onConsentGiven={grantConsent}
            onCalculate={calculate}
            generateUpgradeGrowth={generateUpgradeGrowth}
            upgradeGrowthSeries={calcUpgradeGrowthSeries}
            upgradeGrowthLoading={calcUpgradeGrowthLoading}
            upgradeGrowthError={calcUpgradeGrowthError}
          />
        </TabsContent>

        <TabsContent
          value="repositories"
          className="motion-safe:data-[state=active]:animate-in motion-safe:data-[state=active]:fade-in mt-4 motion-safe:data-[state=active]:duration-150"
        >
          <RepositoriesTab
            repos={data.repos}
            jobs={data.jobInfo}
            sobr={data.sobr}
            extents={data.extents}
            capExtents={data.capExtents}
            archExtents={data.archExtents}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
