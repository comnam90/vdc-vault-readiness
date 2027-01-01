export interface SafeJob {
  JobName: string;
  JobType: string;
  Encrypted: boolean;
  /** `null` means the job has no VBR repository (e.g. a cloud plug-in policy). */
  RepoName: string | null;
  RetainDays: number | null;
  GfsDetails: string | null;
  SourceSizeGB: number | null;
  OnDiskGB: number | null;
  RetentionScheme: string | null;
  CompressionLevel: string | null;
  BlockSize: string | null;
  GfsEnabled: boolean | null;
  ActiveFullEnabled: boolean | null;
  SyntheticFullEnabled: boolean | null;
  BackupChainType: string | null;
  IndexingEnabled: boolean | null;
  archiveOffloadDays?: number;
}

export interface SafeBackupServer {
  Version: string;
  Name: string;
}

export interface SafeSecuritySummary {
  BackupFileEncryptionEnabled: boolean;
  ConfigBackupEncryptionEnabled: boolean;
}

export interface SafeLicense {
  Edition: string;
  Status: string;
}

export interface SafeJobSession {
  JobName: string;
  MaxDataSize: number | null;
  AvgChangeRate: number | null;
  SuccessRate: number | null;
  SessionCount: number | null;
  Fails: number | null;
  AvgJobTime: string | null;
  MaxJobTime: string | null;
  AvgDedupRatio: number | null;
  AvgCompressRatio: number | null;
}

export interface SafeSobr {
  Name: string;
  EnableCapacityTier: boolean;
  CapacityTierCopy: boolean;
  CapacityTierMove: boolean;
  ArchiveTierEnabled: boolean;
  ImmutableEnabled: boolean;
  ExtentCount: number | null;
  JobCount: number | null;
  PolicyType: string | null;
  UsePerVMFiles: boolean | null;
  CapTierType: string | null;
  ImmutablePeriod: number | null;
  SizeLimitEnabled: boolean | null;
  SizeLimit: number | null;
}

export interface SafeCapExtent {
  Name: string;
  SobrName: string;
  EncryptionEnabled: boolean;
  ImmutableEnabled: boolean;
  Type: string | null;
  Status: string | null;
  CopyModeEnabled: boolean | null;
  MoveModeEnabled: boolean | null;
  MovePeriodDays: number | null;
  ImmutablePeriod: number | null;
  SizeLimitEnabled: boolean | null;
  SizeLimit: number | null;
  GatewayServer: string | null;
  ConnectionType: string | null;
  ImmutabilityMode: string | null;
}

export interface SafeArchExtent {
  SobrName: string;
  Name: string;
  ArchiveTierEnabled: boolean;
  EncryptionEnabled: boolean;
  ImmutableEnabled: boolean;
  OffloadPeriod: number | null;
  CostOptimizedEnabled: boolean | null;
  FullBackupModeEnabled: boolean | null;
  GatewayServer: string | null;
  GatewayMode: string | null;
}

export interface SafeExtent {
  Name: string;
  SobrName: string;
  Type: string | null;
  Host: string | null;
  ImmutabilitySupported: boolean | null;
  FreeSpaceTB: number | null;
  TotalSpaceTB: number | null;
  FreeSpacePercent: number | null;
}

export interface SafeRepo {
  Name: string;
  JobCount: number | null;
  TotalSpaceTB: number | null;
  FreeSpaceTB: number | null;
  ImmutabilitySupported: boolean;
  Type: string | null;
  Host: string | null;
  Path: string | null;
  MaxTasks: number | null;
  IsPerVmBackupFiles: boolean | null;
  IsDecompress: boolean | null;
  AlignBlocks: boolean | null;
  IsRotatedDrives: boolean | null;
  FreeSpacePercent: number | null;
}

export interface SafeJobSummary {
  JobType: string;
  Count: number;
}

export type DataError = {
  level: "Data Error";
  /** Dropped row: the whole row was left out. Unreadable value: only the field was blanked. */
  kind: "dropped-row" | "unreadable-value";
  section:
    | "backupServer"
    | "securitySummary"
    | "jobInfo"
    | "Licenses"
    | "jobSessionSummaryByJob"
    | "jobSummary"
    | "sobr"
    | "capextents"
    | "archextents"
    | "extents"
    | "repos";
  rowIndex: number;
  /** The row's own name. Absent when it's unreadable or the section has no name column. */
  itemName?: string;
  field: string;
  /** Safe to display: never contains the raw cell value. */
  reason: string;
};

export interface NormalizedDataset {
  backupServer: SafeBackupServer[];
  securitySummary: SafeSecuritySummary[];
  jobInfo: SafeJob[];
  Licenses: SafeLicense[];
  jobSessionSummary: SafeJobSession[];
  jobSummary: SafeJobSummary[];
  sobr: SafeSobr[];
  extents: SafeExtent[];
  capExtents: SafeCapExtent[];
  archExtents: SafeArchExtent[];
  repos: SafeRepo[];
  dataErrors: DataError[];
}

export interface PipelineStep {
  id: string;
  label: string;
}
