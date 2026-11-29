# ADR 0003: Cloud plug-in policies and cloud-native jobs

- **Status:** Accepted
- **Date:** 2026-11-27
- **Branch:** fix/100-cloud-plugin-policies
- **Spec:** #96 (evidence in #94)

## Context

A VBR server that runs the Veeam Backup for AWS, Azure or Google Cloud plug-ins exports those policies in `jobInfo` with an empty `RepoName`. They write to storage managed by the cloud appliance, not to a VBR repository. The normalizer treated `RepoName` as required, so it dropped every one of them as a data error. On a VBR 13.1.1 export, 17 of 22 jobs disappeared from the Jobs tab, sizing and every rule, and nothing on screen said so.

Older exports carry the same policies under the raw JobType `VmbApiPolicyTempJob`. Upstream (`CModel.cs`, its ADR 0020) defines that as the parent type for every VM Backup API plug-in: AWS, Azure and GCE, but also Proxmox VE, Nutanix AHV and HPE Morpheus, whose jobs do write to VBR repositories.

`Platform` is empty on every `jobInfo` row in current exports, so it can't identify these jobs.

## Decision

### Two definitions

- A **cloud plug-in job type** is a friendly `AWS … Backup`, `Azure … Backup`, `GCE Backup` or `Google … Backup` label (matched case-insensitively), or the legacy raw `VmbApiPolicyTempJob`. Proxmox, AHV and Morpheus friendly labels are not included. It answers yes or no and doesn't say which cloud. Code: `isCloudPluginJobType()` in `src/lib/job-type-filter.ts`.
- A **cloud-native job** has a cloud plug-in job type **and** no repository. Code: `isCloudNativeJob()` in the same module.

Rules and sizing use the job-level definition, `isCloudNativeJob()` (`job-encryption` since #101, the weighted change rate since #102), never the type predicate on its own. The legacy raw type is ambiguous, so a `VmbApiPolicyTempJob` row that has a repository stays an ordinary job: it may be a Proxmox, AHV or Morpheus job, and its encryption and change-rate data are real.

Both live next to `isExcludedJobType()`, so every rule about what a JobType string means sits in one module.

### `null` means "no VBR repository"

`SafeJob.RepoName` is `string | null` (#98). The normalizer accepts a missing `RepoName`, as `null`, for cloud plug-in job types only. Every other type still records `Missing required RepoName` and drops the row, so genuinely broken rows are still caught.

We rejected a sentinel string such as `"(cloud-native)"`: it could collide with a real repository name, and the compiler wouldn't flag consumers that treat it as a repository. With `null`, the type change makes every consumer handle the case.

What this means for the existing views:

- The Jobs tab shows the repository as "Cloud-native" (`formatRepoName()`), and the repository filter can select it.
- Per-repository aggregations (size-by-repository chart, Repositories tab) leave these jobs out, so those views only describe VBR repositories.
- Sizing's total source TB includes cloud-native jobs' `SourceSizeGB`.
- Sizing's weighted change rate treats a cloud-native job's `0` change rate as missing, because upstream writes `0` when it couldn't collect the value (#102). Ordinary jobs' zeros, including a legacy `VmbApiPolicyTempJob` row with a repository, still count, and so does a cloud-native job's non-zero rate.

### The exported fields aren't reliable for these jobs

The upstream veeam-healthcheck collector reads every `jobInfo` row through VBR's generic job object, which doesn't know about the cloud appliance:

- **Retention, GFS and `Encrypted`** come from VBR's generic job storage options (`$Job.BackupStorageOptions` and `$Job.options.gfspolicy` in `Get-VhcJob.ps1`), not from the appliance's policy. The real encryption is set in the appliance (when sending directly to Vault) or on a backup copy job.
- **The repository** comes from a lookup by `TargetRepositoryId`, which never matches appliance-managed storage. Hence the empty `RepoName`.
- **`0`** is the collector's fallback for "not collected" in change rate, data size and source size. Every plug-in session in the 13.1.1 export reports `AvgChangeRate` 0.

For now, retention and GFS are kept as exported (#104 will check them against a lab). Sizing treats a cloud-native job's `0` change rate as missing (#102; see above).

### How rules treat cloud-native jobs

- **`job-encryption` (#101):** an unencrypted cloud-native job never makes the rule fail, because its `Encrypted` flag can't be verified.
  - If unencrypted ordinary jobs (not SOBR-exempt) are present, the rule fails with only those jobs as affected items, and the message counts the cloud-native jobs that couldn't be verified and names the first 5.
  - Otherwise it warns, listing the SOBR-exempt and cloud-native jobs. The message explains that cloud plug-in encryption is configured in the Veeam Backup for AWS / Azure / Google Cloud appliance and asks the user to confirm that the Vault repository or backup copy job is encrypted.
  - A legacy `VmbApiPolicyTempJob` row with a repository is an ordinary job, so its unencrypted flag still fails the rule.
- **`retention-period`:** unchanged; it uses the exported retention until #104 settles whether those values are real.
- **`active-full`:** unchanged; every plug-in row exports Active Full off.
- **Capacity-tier residency and the SOBR exemption:** never match a `null` repository.

## Alternatives Considered

- **Keep dropping them, but show `dataErrors`.** Rejected: these workloads are in scope for Vault (directly, or through a backup copy job) and must count towards sizing. They aren't a data-quality problem. Showing `dataErrors` is tracked separately (#103).
- **Treat every `VmbApiPolicyTempJob` row as cloud-native.** Rejected: legacy rows with a repository may be Proxmox, AHV or Morpheus jobs.

## Consequences

- **Positive:** cloud plug-in policies appear in the Jobs tab and count towards sizing's total source TB, instead of disappearing silently.
- **Positive:** `job-encryption` no longer blocks readiness on an encryption flag the healthcheck can't see; it asks the user to confirm encryption on the appliance or backup copy job instead (#101).
- **Positive:** sizing's weighted change rate is no longer dragged down by cloud-native jobs' uncollected `0` rates (#102). On the 13.1.1 sample it is 0.31 rather than about 0.029.
- **Negative:** when every job with a usable rate is cloud-native, the change rate is unknown, and the sizing request still falls back to 0% (#111). The Jobs tab still shows cloud-native jobs' `0` change rate as a real 0% (#112).

## References

- Spec #96; evidence #94; tickets #98 (nullable `RepoName`), #100, #101, #102, #104; follow-ups #111, #112.
- Upstream veeam-healthcheck: `CModel.cs` (the `VmbApiPolicyTempJob` parent type) and `Get-VhcJob.ps1` (job storage options).
- Sample: `veeam-healthcheck.v13.1-cloud-plugin-policies.example.json`.
