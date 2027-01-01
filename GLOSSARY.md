# VDC Vault Readiness

Checks whether a Veeam Backup & Replication environment, as described by a veeam-healthcheck export, is ready to send backups to Veeam Data Cloud Vault.

## Language

### Jobs

**Cloud plug-in job type**:
A JobType label for a Veeam Backup for AWS, Azure or Google Cloud policy, or the legacy raw `VmbApiPolicyTempJob` type. Excludes the Proxmox, AHV and Morpheus friendly labels.
_Avoid_: cloud job type, VMB API job

**Cloud-native job**:
A job with a cloud plug-in job type and no VBR repository; it writes to storage managed by the cloud appliance.
_Avoid_: cloud plug-in job (for this job-level meaning), repo-less job

**Ordinary job**:
Any job that isn't a cloud-native job, including a legacy `VmbApiPolicyTempJob` job that has a repository.
_Avoid_: standard job, normal job

### Data quality

**Data error**:
A problem found while reading the healthcheck export that leaves out or blanks some of its data. Every data error is either a **dropped row** or an **unreadable value**.
_Avoid_: parse error, validation error, bad row

**Dropped row**:
A healthcheck row left out of the analysis entirely because a required field is missing or unreadable. A row excluded on purpose, such as a replication job or a "Total" row, isn't a dropped row.
_Avoid_: skipped row, invalid row, missing row

**Unreadable value**:
An optional field that has a value the analysis can't interpret, so it's treated as unknown while the rest of the row is kept. An empty optional field isn't an unreadable value.
_Avoid_: invalid value, nulled field
