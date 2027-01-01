import { describe, it, expect } from "vitest";
import { normalizeHealthcheck } from "@/lib/normalizer";
import type {
  BackupServer,
  JobInfo,
  License,
  ParsedHealthcheckSections,
  SecuritySummary,
} from "@/types/healthcheck";

describe("normalizeHealthcheck", () => {
  it("converts boolean strings to booleans", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [{ Version: "13.0.1.1071", Name: "ServerA" }],
      securitySummary: [
        {
          BackupFileEncryptionEnabled: "True",
          ConfigBackupEncryptionEnabled: "False",
        },
      ],
      jobInfo: [
        {
          JobName: "Job A",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo1",
        },
        {
          JobName: "Job B",
          JobType: "Backup",
          Encrypted: "False",
          RepoName: "Repo2",
        },
      ],
      Licenses: [{ Edition: "Enterprise", Status: "Active" }],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo[0].Encrypted).toBe(true);
    expect(result.jobInfo[1].Encrypted).toBe(false);
    expect(result.securitySummary[0].BackupFileEncryptionEnabled).toBe(true);
    expect(result.securitySummary[0].ConfigBackupEncryptionEnabled).toBe(false);
  });

  it("excludes Replica job types from normalized output", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "Rep1",
          JobType: "Replica",
          Encrypted: "True",
          RepoName: "Repo1",
        },
        {
          JobName: "Job B",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo2",
        },
      ],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo).toHaveLength(1);
    expect(result.jobInfo[0].JobName).toBe("Job B");
    expect(result.dataErrors).toHaveLength(0);
  });

  it("excludes all Replica jobs when multiple Replica jobs exist", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "Rep1",
          JobType: "Replica",
          Encrypted: "True",
          RepoName: "Repo1",
        },
        {
          JobName: "Rep2",
          JobType: "Replica",
          Encrypted: "False",
          RepoName: "Repo2",
        },
      ],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo).toHaveLength(0);
    expect(result.dataErrors).toHaveLength(0);
  });

  it("excludes friendly-label replication jobs emitted by current healthcheck exports", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "VM Replica",
          JobType: "VMware Replication",
          Encrypted: "False",
          RepoName: "Repo1",
        },
        {
          JobName: "HV Replica",
          JobType: "Hyper-V Replication",
          Encrypted: "False",
          RepoName: "Repo1",
        },
        {
          JobName: "Job B",
          JobType: "VMware Backup",
          Encrypted: "True",
          RepoName: "Repo2",
        },
      ],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo.map((j) => j.JobName)).toEqual(["Job B"]);
    expect(result.dataErrors).toHaveLength(0);
  });

  it("excludes Proxmox replication jobs exported with the bare 'Proxmox ' label", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "PVE Replica",
          JobType: "Proxmox ",
          Encrypted: "False",
          RepoName: "Repo1",
        },
        {
          JobName: "PVE Backup",
          JobType: "Proxmox Backup",
          Encrypted: "True",
          RepoName: "Repo1",
        },
      ],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo.map((j) => j.JobName)).toEqual(["PVE Backup"]);
    expect(result.dataErrors).toHaveLength(0);
  });

  it("drops jobs missing required fields and logs data errors", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [{ Version: "13.0.1.1071", Name: "ServerA" }],
      securitySummary: [
        {
          BackupFileEncryptionEnabled: "True",
          ConfigBackupEncryptionEnabled: "True",
        },
      ],
      jobInfo: [
        {
          JobName: null,
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo1",
        },
        {
          JobName: "Job B",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo2",
        },
      ],
      Licenses: [{ Edition: "Enterprise", Status: "Active" }],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo).toHaveLength(1);
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "jobInfo",
      rowIndex: 0,
      field: "JobName",
    });
  });

  it("defaults to empty arrays when sections are empty", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result).toEqual({
      backupServer: [],
      securitySummary: [],
      jobInfo: [],
      Licenses: [],
      jobSessionSummary: [],
      jobSummary: [],
      sobr: [],
      capExtents: [],
      extents: [],
      archExtents: [],
      repos: [],
      dataErrors: [],
    });
  });

  it("handles missing sections by defaulting to empty arrays", () => {
    const raw: Partial<ParsedHealthcheckSections> = {
      jobInfo: [
        {
          JobName: "Job A",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo1",
        },
      ],
    };

    const result = normalizeHealthcheck(raw);

    expect(result).toEqual({
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "Job A",
          JobType: "Backup",
          Encrypted: true,
          RepoName: "Repo1",
          RetainDays: null,
          GfsDetails: null,
          OnDiskGB: null,
          RetentionScheme: null,
          CompressionLevel: null,
          BlockSize: null,
          GfsEnabled: null,
          ActiveFullEnabled: null,
          SyntheticFullEnabled: null,
          BackupChainType: null,
          IndexingEnabled: null,
          SourceSizeGB: null,
        },
      ],
      Licenses: [],
      jobSessionSummary: [],
      jobSummary: [],
      sobr: [],
      capExtents: [],
      extents: [],
      archExtents: [],
      repos: [],
      dataErrors: [],
    });
  });

  it("defaults non-array sections to empty arrays", () => {
    const raw: Partial<ParsedHealthcheckSections> = JSON.parse(
      '{"jobInfo":{},"backupServer":"nope","securitySummary":0,"Licenses":{}}',
    );

    const result = normalizeHealthcheck(raw);

    expect(result).toEqual({
      backupServer: [],
      securitySummary: [],
      jobInfo: [],
      Licenses: [],
      jobSessionSummary: [],
      jobSummary: [],
      sobr: [],
      capExtents: [],
      extents: [],
      archExtents: [],
      repos: [],
      dataErrors: [],
    });
  });

  it("drops backupServer entry missing Version field and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [
        {
          Version: null,
          Name: "ServerA",
        },
        {
          Version: "13.0.1.1071",
          Name: "ServerB",
        },
      ],
      securitySummary: [],
      jobInfo: [],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.backupServer).toHaveLength(1);
    expect(result.backupServer[0].Name).toBe("ServerB");
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "backupServer",
      rowIndex: 0,
      field: "Version",
    });
  });

  it("drops backupServer entry missing Name field and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [
        {
          Version: "13.0.1.1071",
          Name: null,
        },
        {
          Version: "13.0.1.1071",
          Name: "ServerB",
        },
      ],
      securitySummary: [],
      jobInfo: [],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.backupServer).toHaveLength(1);
    expect(result.backupServer[0].Name).toBe("ServerB");
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "backupServer",
      rowIndex: 0,
      field: "Name",
    });
  });

  it("drops securitySummary entry with invalid BackupFileEncryptionEnabled and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [
        {
          BackupFileEncryptionEnabled: "InvalidValue",
          ConfigBackupEncryptionEnabled: "True",
        },
        {
          BackupFileEncryptionEnabled: "True",
          ConfigBackupEncryptionEnabled: "False",
        },
      ],
      jobInfo: [],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.securitySummary).toHaveLength(1);
    expect(result.securitySummary[0].BackupFileEncryptionEnabled).toBe(true);
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "securitySummary",
      rowIndex: 0,
      field: "BackupFileEncryptionEnabled",
    });
  });

  it("drops securitySummary entry with invalid ConfigBackupEncryptionEnabled and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [
        {
          BackupFileEncryptionEnabled: "True",
          ConfigBackupEncryptionEnabled: "MaybeTrue",
        },
        {
          BackupFileEncryptionEnabled: "False",
          ConfigBackupEncryptionEnabled: "True",
        },
      ],
      jobInfo: [],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.securitySummary).toHaveLength(1);
    expect(result.securitySummary[0].ConfigBackupEncryptionEnabled).toBe(true);
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "securitySummary",
      rowIndex: 0,
      field: "ConfigBackupEncryptionEnabled",
    });
  });

  it("drops securitySummary entry with missing BackupFileEncryptionEnabled and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [
        {
          BackupFileEncryptionEnabled: null,
          ConfigBackupEncryptionEnabled: "True",
        },
        {
          BackupFileEncryptionEnabled: "True",
          ConfigBackupEncryptionEnabled: "False",
        },
      ],
      jobInfo: [],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.securitySummary).toHaveLength(1);
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "securitySummary",
      rowIndex: 0,
      field: "BackupFileEncryptionEnabled",
    });
  });

  it("drops Licenses entry missing Status field and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [],
      Licenses: [
        {
          Edition: "Enterprise",
          Status: "",
        },
        {
          Edition: "Standard",
          Status: "Active",
        },
      ],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.Licenses).toHaveLength(1);
    expect(result.Licenses[0].Edition).toBe("Standard");
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "Licenses",
      rowIndex: 0,
      field: "Status",
    });
  });

  it("drops Licenses entry missing Edition field and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [],
      Licenses: [
        {
          Edition: "",
          Status: "Active",
        },
        {
          Edition: "Enterprise",
          Status: "Active",
        },
      ],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.Licenses).toHaveLength(1);
    expect(result.Licenses[0].Edition).toBe("Enterprise");
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "Licenses",
      rowIndex: 0,
      field: "Edition",
    });
  });

  it("drops securitySummary entry missing ConfigBackupEncryptionEnabled and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [
        {
          BackupFileEncryptionEnabled: "True",
          ConfigBackupEncryptionEnabled: null,
        },
        {
          BackupFileEncryptionEnabled: "False",
          ConfigBackupEncryptionEnabled: "True",
        },
      ],
      jobInfo: [],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.securitySummary).toHaveLength(1);
    expect(result.securitySummary[0].BackupFileEncryptionEnabled).toBe(false);
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "securitySummary",
      rowIndex: 0,
      field: "ConfigBackupEncryptionEnabled",
    });
  });

  it("trims and lowercases boolean strings", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [
        {
          BackupFileEncryptionEnabled: " TRUE ",
          ConfigBackupEncryptionEnabled: "false",
        },
      ],
      jobInfo: [],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.securitySummary[0].BackupFileEncryptionEnabled).toBe(true);
    expect(result.securitySummary[0].ConfigBackupEncryptionEnabled).toBe(false);
  });

  it("drops jobs with invalid boolean values", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "Job A",
          JobType: "Backup",
          Encrypted: "yes",
          RepoName: "Repo1",
        },
        {
          JobName: "Job B",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo2",
        },
      ],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo).toHaveLength(1);
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "jobInfo",
      rowIndex: 0,
      field: "Encrypted",
    });
  });

  it("trims and lowercases jobInfo Encrypted boolean", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "Job A",
          JobType: "Backup",
          Encrypted: " TRUE ",
          RepoName: "Repo1",
        },
        {
          JobName: "Job B",
          JobType: "Backup",
          Encrypted: " false ",
          RepoName: "Repo2",
        },
      ],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo).toHaveLength(2);
    expect(result.jobInfo[0].Encrypted).toBe(true);
    expect(result.jobInfo[1].Encrypted).toBe(false);
    expect(result.dataErrors).toHaveLength(0);
  });

  it("drops jobs missing required JobType and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "Job A",
          JobType: null,
          Encrypted: "True",
          RepoName: "Repo1",
        },
        {
          JobName: "Job B",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo2",
        },
      ],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo).toHaveLength(1);
    expect(result.jobInfo[0].JobName).toBe("Job B");
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "jobInfo",
      rowIndex: 0,
      field: "JobType",
    });
    expect(result.dataErrors[0].reason).toBeTruthy();
    expect(typeof result.dataErrors[0].reason).toBe("string");
  });

  it("drops jobs missing required RepoName and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "Job A",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: null,
        },
        {
          JobName: "Job B",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo2",
        },
      ],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo).toHaveLength(1);
    expect(result.jobInfo[0].JobName).toBe("Job B");
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "jobInfo",
      rowIndex: 0,
      field: "RepoName",
    });
  });

  it("drops jobs missing required Encrypted and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "Job A",
          JobType: "Backup",
          Encrypted: null,
          RepoName: "Repo1",
        },
        {
          JobName: "Job B",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo2",
        },
      ],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo).toHaveLength(1);
    expect(result.jobInfo[0].JobName).toBe("Job B");
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "jobInfo",
      rowIndex: 0,
      field: "Encrypted",
    });
  });

  it("drops jobs with blank JobType and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "Job A",
          JobType: "",
          Encrypted: "True",
          RepoName: "Repo1",
        },
        {
          JobName: "Job B",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo2",
        },
      ],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo).toHaveLength(1);
    expect(result.jobInfo[0].JobName).toBe("Job B");
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "jobInfo",
      rowIndex: 0,
      field: "JobType",
    });
  });

  it("drops jobs with blank RepoName and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "Job A",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "   ",
        },
        {
          JobName: "Job B",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo2",
        },
      ],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo).toHaveLength(1);
    expect(result.jobInfo[0].JobName).toBe("Job B");
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "jobInfo",
      rowIndex: 0,
      field: "RepoName",
    });
  });

  it("drops jobs with blank Encrypted and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "Job A",
          JobType: "Backup",
          Encrypted: "",
          RepoName: "Repo1",
        },
        {
          JobName: "Job B",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo2",
        },
      ],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo).toHaveLength(1);
    expect(result.jobInfo[0].JobName).toBe("Job B");
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "jobInfo",
      rowIndex: 0,
      field: "Encrypted",
    });
  });

  it("drops jobs with blank JobName and logs data error", () => {
    const raw: ParsedHealthcheckSections = {
      backupServer: [],
      securitySummary: [],
      jobInfo: [
        {
          JobName: "",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo1",
        },
        {
          JobName: "Job B",
          JobType: "Backup",
          Encrypted: "True",
          RepoName: "Repo2",
        },
      ],
      Licenses: [],
    };

    const result = normalizeHealthcheck(raw);

    expect(result.jobInfo).toHaveLength(1);
    expect(result.jobInfo[0].JobName).toBe("Job B");
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "jobInfo",
      rowIndex: 0,
      field: "JobName",
    });
  });

  describe("null/undefined array elements", () => {
    it("drops null elements in jobInfo and logs data error", () => {
      const raw = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          null as unknown as JobInfo,
          {
            JobName: "Job B",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo2",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo).toHaveLength(1);
      expect(result.jobInfo[0].JobName).toBe("Job B");
      expect(result.dataErrors).toHaveLength(1);
      expect(result.dataErrors[0]).toMatchObject({
        level: "Data Error",
        section: "jobInfo",
        rowIndex: 0,
        field: "_row",
      });
    });

    it("drops undefined elements in backupServer and logs data error", () => {
      const raw = {
        backupServer: [
          undefined as unknown as BackupServer,
          { Version: "13.0.1.1071", Name: "ServerB" },
        ],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.backupServer).toHaveLength(1);
      expect(result.backupServer[0].Name).toBe("ServerB");
      expect(result.dataErrors).toHaveLength(1);
      expect(result.dataErrors[0]).toMatchObject({
        level: "Data Error",
        section: "backupServer",
        rowIndex: 0,
        field: "_row",
      });
    });

    it("drops null elements in securitySummary and logs data error", () => {
      const raw = {
        backupServer: [],
        securitySummary: [
          null as unknown as SecuritySummary,
          {
            BackupFileEncryptionEnabled: "True",
            ConfigBackupEncryptionEnabled: "False",
          },
        ],
        jobInfo: [],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.securitySummary).toHaveLength(1);
      expect(result.securitySummary[0].BackupFileEncryptionEnabled).toBe(true);
      expect(result.dataErrors).toHaveLength(1);
      expect(result.dataErrors[0]).toMatchObject({
        level: "Data Error",
        section: "securitySummary",
        rowIndex: 0,
        field: "_row",
      });
    });

    it("drops null elements in Licenses and logs data error", () => {
      const raw = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [
          null as unknown as License,
          { Edition: "Enterprise", Status: "Active" },
        ],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.Licenses).toHaveLength(1);
      expect(result.Licenses[0].Edition).toBe("Enterprise");
      expect(result.dataErrors).toHaveLength(1);
      expect(result.dataErrors[0]).toMatchObject({
        level: "Data Error",
        section: "Licenses",
        rowIndex: 0,
        field: "_row",
      });
    });
  });

  describe("RetainDays extraction", () => {
    it("parses valid numeric RetainDays string to number", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            RetainDays: "7",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo).toHaveLength(1);
      expect(result.jobInfo[0].RetainDays).toBe(7);
    });

    it("parses RetainDays with whitespace", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            RetainDays: " 14 ",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].RetainDays).toBe(14);
    });

    it("defaults RetainDays to null when empty string", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            RetainDays: "",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].RetainDays).toBeNull();
      expect(result.dataErrors).toHaveLength(0);
    });

    it("defaults RetainDays to null when missing and logs no error", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].RetainDays).toBeNull();
      expect(result.dataErrors).toHaveLength(0);
    });

    it("defaults RetainDays to null and logs DataError for non-numeric value", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            RetainDays: "abc",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo).toHaveLength(1);
      expect(result.jobInfo[0].RetainDays).toBeNull();
      expect(result.dataErrors).toHaveLength(1);
      expect(result.dataErrors[0]).toMatchObject({
        level: "Data Error",
        section: "jobInfo",
        rowIndex: 0,
        field: "RetainDays",
      });
    });

    it("defaults RetainDays to null when null value", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            RetainDays: null,
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].RetainDays).toBeNull();
      expect(result.dataErrors).toHaveLength(0);
    });
  });

  describe("GfsDetails extraction", () => {
    it("extracts non-empty GfsDetails as raw string", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            GfsDetails: "Weekly:1,Monthly:1",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].GfsDetails).toBe("Weekly:1,Monthly:1");
    });

    it("defaults GfsDetails to null when empty string", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            GfsDetails: "",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].GfsDetails).toBeNull();
    });

    it("defaults GfsDetails to null when missing", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].GfsDetails).toBeNull();
    });

    it("trims whitespace from GfsDetails", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            GfsDetails: "  Weekly:1  ",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].GfsDetails).toBe("Weekly:1");
    });

    it("defaults GfsDetails to null when null value", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            GfsDetails: null,
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].GfsDetails).toBeNull();
    });
  });

  describe("SourceSizeGB extraction", () => {
    it("parses valid numeric SourceSizeGB string to number", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            SourceSizeGB: "12.14",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo).toHaveLength(1);
      expect(result.jobInfo[0].SourceSizeGB).toBe(12.14);
    });

    it("parses SourceSizeGB with whitespace", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            SourceSizeGB: " 1024 ",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].SourceSizeGB).toBe(1024);
    });

    it("defaults SourceSizeGB to null when empty string", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            SourceSizeGB: "",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].SourceSizeGB).toBeNull();
      expect(result.dataErrors).toHaveLength(0);
    });

    it("defaults SourceSizeGB to null when missing and logs no error", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].SourceSizeGB).toBeNull();
      expect(result.dataErrors).toHaveLength(0);
    });

    it("defaults SourceSizeGB to null and logs DataError for non-numeric value", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            SourceSizeGB: "abc",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo).toHaveLength(1);
      expect(result.jobInfo[0].SourceSizeGB).toBeNull();
      expect(result.dataErrors).toHaveLength(1);
      expect(result.dataErrors[0]).toMatchObject({
        level: "Data Error",
        section: "jobInfo",
        rowIndex: 0,
        field: "SourceSizeGB",
      });
    });

    it("defaults SourceSizeGB to null when null value", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            SourceSizeGB: null,
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].SourceSizeGB).toBeNull();
      expect(result.dataErrors).toHaveLength(0);
    });
  });

  describe("jobSessionSummaryByJob normalization", () => {
    it("parses valid job session records", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary).toHaveLength(1);
      expect(result.jobSessionSummary[0]).toEqual({
        JobName: "Job_53",
        MaxDataSize: 0.0065,
        AvgChangeRate: 66.15,
        SuccessRate: null,
        SessionCount: null,
        Fails: null,
        AvgJobTime: null,
        MaxJobTime: null,
        AvgDedupRatio: null,
        AvgCompressRatio: null,
      });
    });

    it("parses multiple job session records", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
        },
        {
          JobName: "Job_54",
          MaxDataSize: "0.0082",
          AvgChangeRate: "1.43",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary).toHaveLength(2);
      expect(result.jobSessionSummary[0].JobName).toBe("Job_53");
      expect(result.jobSessionSummary[1].JobName).toBe("Job_54");
      expect(result.jobSessionSummary[1].MaxDataSize).toBe(0.0082);
      expect(result.jobSessionSummary[1].AvgChangeRate).toBe(1.43);
    });

    it("defaults MaxDataSize to null when empty string", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "",
          AvgChangeRate: "66.15",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary[0].MaxDataSize).toBeNull();
    });

    it("defaults AvgChangeRate to null when empty string", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary[0].AvgChangeRate).toBeNull();
    });

    describe("AvgDedupRatio and AvgCompressRatio parsing", () => {
      it("parses 'x'-suffixed values as numbers", () => {
        const raw = {
          jobSessionSummaryByJob: {
            Headers: ["JobName", "AvgDedupRatio", "AvgCompressRatio"],
            Rows: [],
          },
        };
        const sessions = [
          {
            JobName: "JobA",
            AvgDedupRatio: "3.03x",
            AvgCompressRatio: "1.56x",
          },
        ];
        const result = normalizeHealthcheck(raw as never, sessions);
        expect(result.jobSessionSummary[0].AvgDedupRatio).toBe(3.03);
        expect(result.jobSessionSummary[0].AvgCompressRatio).toBe(1.56);
      });

      it("parses values without 'x' suffix as numbers", () => {
        const raw = { jobSessionSummaryByJob: { Headers: [], Rows: [] } };
        const sessions = [
          {
            JobName: "JobA",
            AvgDedupRatio: "3.03",
            AvgCompressRatio: "1.56",
          },
        ];
        const result = normalizeHealthcheck(raw as never, sessions);
        expect(result.jobSessionSummary[0].AvgDedupRatio).toBe(3.03);
        expect(result.jobSessionSummary[0].AvgCompressRatio).toBe(1.56);
      });

      it("returns null for empty string without emitting a DataError", () => {
        const raw = { jobSessionSummaryByJob: { Headers: [], Rows: [] } };
        const sessions = [
          {
            JobName: "JobA",
            AvgDedupRatio: "",
            AvgCompressRatio: "",
          },
        ];
        const result = normalizeHealthcheck(raw as never, sessions);
        expect(result.jobSessionSummary[0].AvgDedupRatio).toBeNull();
        expect(result.jobSessionSummary[0].AvgCompressRatio).toBeNull();
        expect(
          result.dataErrors.filter((e) => e.field.includes("Ratio")),
        ).toHaveLength(0);
      });

      it("returns null when fields are absent from the record (legacy healthcheck)", () => {
        const raw = { jobSessionSummaryByJob: { Headers: [], Rows: [] } };
        const sessions = [{ JobName: "JobA" }];
        const result = normalizeHealthcheck(raw as never, sessions);
        expect(result.jobSessionSummary[0].AvgDedupRatio).toBeNull();
        expect(result.jobSessionSummary[0].AvgCompressRatio).toBeNull();
        expect(
          result.dataErrors.filter((e) => e.field.includes("Ratio")),
        ).toHaveLength(0);
      });

      it("returns null and emits a DataError for garbage values", () => {
        const raw = { jobSessionSummaryByJob: { Headers: [], Rows: [] } };
        const sessions = [
          {
            JobName: "JobA",
            AvgDedupRatio: "abc",
            AvgCompressRatio: "not-a-number",
          },
        ];
        const result = normalizeHealthcheck(raw as never, sessions);
        expect(result.jobSessionSummary[0].AvgDedupRatio).toBeNull();
        expect(result.jobSessionSummary[0].AvgCompressRatio).toBeNull();
        const ratioErrors = result.dataErrors.filter((e) =>
          e.field.includes("Ratio"),
        );
        expect(ratioErrors).toHaveLength(2);
        expect(ratioErrors.map((e) => e.field).sort()).toEqual([
          "AvgCompressRatio",
          "AvgDedupRatio",
        ]);
      });

      it("returns null and emits a DataError for a bare 'x' (no number)", () => {
        const raw = { jobSessionSummaryByJob: { Headers: [], Rows: [] } };
        const sessions = [
          {
            JobName: "JobA",
            AvgDedupRatio: "x",
            AvgCompressRatio: "X",
          },
        ];
        const result = normalizeHealthcheck(raw as never, sessions);
        expect(result.jobSessionSummary[0].AvgDedupRatio).toBeNull();
        expect(result.jobSessionSummary[0].AvgCompressRatio).toBeNull();
        const ratioErrors = result.dataErrors.filter((e) =>
          e.field.includes("Ratio"),
        );
        expect(ratioErrors).toHaveLength(2);
      });
    });

    it("defaults MaxDataSize to null and logs DataError for non-numeric value", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "abc",
          AvgChangeRate: "66.15",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary[0].MaxDataSize).toBeNull();
      expect(result.dataErrors.some((e) => e.field === "MaxDataSize")).toBe(
        true,
      );
    });

    it("defaults AvgChangeRate to null and logs DataError for non-numeric value", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "notanumber",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary[0].AvgChangeRate).toBeNull();
      expect(result.dataErrors.some((e) => e.field === "AvgChangeRate")).toBe(
        true,
      );
    });

    it("skips session records with missing JobName", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: null,
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
        },
        {
          JobName: "Job_54",
          MaxDataSize: "0.0082",
          AvgChangeRate: "1.43",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary).toHaveLength(1);
      expect(result.jobSessionSummary[0].JobName).toBe("Job_54");
      expect(
        result.dataErrors.some(
          (e) =>
            e.section === "jobSessionSummaryByJob" && e.field === "JobName",
        ),
      ).toBe(true);
    });

    it("returns empty array when sessionData is undefined", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobSessionSummary).toEqual([]);
    });

    it("returns empty array when sessionData is empty", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw, []);

      expect(result.jobSessionSummary).toEqual([]);
    });

    it("skips non-object elements in sessionData", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        null as unknown as Record<string, string | null | undefined>,
        {
          JobName: "Job_54",
          MaxDataSize: "0.0082",
          AvgChangeRate: "1.43",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary).toHaveLength(1);
      expect(result.jobSessionSummary[0].JobName).toBe("Job_54");
      expect(
        result.dataErrors.some(
          (e) => e.section === "jobSessionSummaryByJob" && e.field === "_row",
        ),
      ).toBe(true);
    });

    it("handles MaxDataSize and AvgChangeRate with null values", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: null,
          AvgChangeRate: null,
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary[0].MaxDataSize).toBeNull();
      expect(result.jobSessionSummary[0].AvgChangeRate).toBeNull();
      expect(result.dataErrors).toHaveLength(0);
    });

    it("filters out 'Total' summary rows to prevent double-counting", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
        },
        {
          JobName: "Total",
          MaxDataSize: "0.0065",
          AvgChangeRate: "33.08",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary).toHaveLength(1);
      expect(result.jobSessionSummary[0].JobName).toBe("Job_53");
    });

    it("filters 'Total' summary rows case-insensitively", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
        },
        {
          JobName: "total",
          MaxDataSize: "0.0130",
          AvgChangeRate: "50.00",
        },
        {
          JobName: "TOTAL",
          MaxDataSize: "0.0130",
          AvgChangeRate: "50.00",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary).toHaveLength(1);
      expect(result.jobSessionSummary[0].JobName).toBe("Job_53");
    });
  });

  describe("jobInfo new field extraction", () => {
    it("extracts OnDiskGB as numeric value", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            OnDiskGB: "809.518127441406",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].OnDiskGB).toBeCloseTo(809.518, 2);
    });

    it("defaults OnDiskGB to null when missing", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].OnDiskGB).toBeNull();
      expect(result.dataErrors).toHaveLength(0);
    });

    it("defaults OnDiskGB to null and logs DataError for non-numeric value", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            OnDiskGB: "invalid",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].OnDiskGB).toBeNull();
      expect(result.dataErrors).toHaveLength(1);
      expect(result.dataErrors[0]).toMatchObject({
        section: "jobInfo",
        field: "OnDiskGB",
      });
    });

    it("extracts GfsEnabled as boolean", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            GfsEnabled: "True",
          },
          {
            JobName: "Job B",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo2",
            GfsEnabled: "False",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].GfsEnabled).toBe(true);
      expect(result.jobInfo[1].GfsEnabled).toBe(false);
    });

    it("defaults GfsEnabled to null when missing", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].GfsEnabled).toBeNull();
    });

    it("extracts RetentionScheme as string", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            RetentionScheme: "Days",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].RetentionScheme).toBe("Days");
    });

    it("defaults RetentionScheme to null when missing", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].RetentionScheme).toBeNull();
    });

    it("extracts CompressionLevel as string", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            CompressionLevel: "Optimal",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].CompressionLevel).toBe("Optimal");
    });

    it("extracts BlockSize as string", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            BlockSize: "1 MB",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].BlockSize).toBe("1 MB");
    });

    it("extracts ActiveFullEnabled as boolean", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            ActiveFullEnabled: "False",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].ActiveFullEnabled).toBe(false);
    });

    it("extracts SyntheticFullEnabled as boolean", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            SyntheticFullEnabled: "True",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].SyntheticFullEnabled).toBe(true);
    });

    it("extracts BackupChainType as string", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            BackupChainType: "Forward Incremental",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].BackupChainType).toBe("Forward Incremental");
    });

    it("extracts IndexingEnabled as boolean", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            IndexingEnabled: "True",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo[0].IndexingEnabled).toBe(true);
    });

    it("does not reject row when new optional fields are invalid", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job A",
            JobType: "Backup",
            Encrypted: "True",
            RepoName: "Repo1",
            OnDiskGB: "notanumber",
            GfsEnabled: "maybe",
            ActiveFullEnabled: "yes",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      // Row is preserved — invalid optional fields default to null
      expect(result.jobInfo).toHaveLength(1);
      expect(result.jobInfo[0].JobName).toBe("Job A");
      expect(result.jobInfo[0].OnDiskGB).toBeNull();
      expect(result.jobInfo[0].GfsEnabled).toBeNull();
      expect(result.jobInfo[0].ActiveFullEnabled).toBeNull();
    });

    it("extracts all new fields together from a complete row", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [
          {
            JobName: "Job_58",
            JobType: "Backup",
            Encrypted: "False",
            RepoName: "Repository_46",
            SourceSizeGB: "12.14",
            OnDiskGB: "0",
            RetentionScheme: "Days",
            RetainDays: "7",
            CompressionLevel: "Optimal",
            BlockSize: "1 MB",
            GfsEnabled: "False",
            GfsDetails: "",
            ActiveFullEnabled: "False",
            SyntheticFullEnabled: "True",
            BackupChainType: "Forward Incremental",
            IndexingEnabled: "False",
          },
        ],
        Licenses: [],
      };

      const result = normalizeHealthcheck(raw);

      expect(result.jobInfo).toHaveLength(1);
      const job = result.jobInfo[0];
      expect(job.SourceSizeGB).toBe(12.14);
      expect(job.OnDiskGB).toBe(0);
      expect(job.RetentionScheme).toBe("Days");
      expect(job.RetainDays).toBe(7);
      expect(job.CompressionLevel).toBe("Optimal");
      expect(job.BlockSize).toBe("1 MB");
      expect(job.GfsEnabled).toBe(false);
      expect(job.GfsDetails).toBeNull();
      expect(job.ActiveFullEnabled).toBe(false);
      expect(job.SyntheticFullEnabled).toBe(true);
      expect(job.BackupChainType).toBe("Forward Incremental");
      expect(job.IndexingEnabled).toBe(false);
    });
  });

  describe("jobSessionSummaryByJob new field extraction", () => {
    it("extracts SuccessRate as numeric value", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
          SuccessRate: "100",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary[0].SuccessRate).toBe(100);
    });

    it("defaults SuccessRate to null when missing", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary[0].SuccessRate).toBeNull();
    });

    it("extracts SessionCount as numeric value", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
          SessionCount: "8",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary[0].SessionCount).toBe(8);
    });

    it("extracts Fails as numeric value", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
          Fails: "1",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary[0].Fails).toBe(1);
    });

    it("extracts AvgJobTime as string", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
          AvgJobTime: "00.08:01:24",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary[0].AvgJobTime).toBe("00.08:01:24");
    });

    it("extracts MaxJobTime as string", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
          MaxJobTime: "00.09:23:18",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary[0].MaxJobTime).toBe("00.09:23:18");
    });

    it("defaults AvgJobTime and MaxJobTime to null when missing", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary[0].AvgJobTime).toBeNull();
      expect(result.jobSessionSummary[0].MaxJobTime).toBeNull();
    });

    it("defaults SessionCount to null and logs DataError for non-numeric value", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
          SessionCount: "abc",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      expect(result.jobSessionSummary[0].SessionCount).toBeNull();
      expect(result.dataErrors.some((e) => e.field === "SessionCount")).toBe(
        true,
      );
    });

    it("extracts all new session fields together from a complete row", () => {
      const raw: ParsedHealthcheckSections = {
        backupServer: [],
        securitySummary: [],
        jobInfo: [],
        Licenses: [],
      };

      const sessionData = [
        {
          JobName: "Job_53",
          MaxDataSize: "0.0065",
          AvgChangeRate: "66.15",
          SuccessRate: "100",
          SessionCount: "8",
          Fails: "1",
          AvgJobTime: "00.08:01:24",
          MaxJobTime: "00.09:23:18",
        },
      ];

      const result = normalizeHealthcheck(raw, sessionData);

      const session = result.jobSessionSummary[0];
      expect(session.SuccessRate).toBe(100);
      expect(session.SessionCount).toBe(8);
      expect(session.Fails).toBe(1);
      expect(session.AvgJobTime).toBe("00.08:01:24");
      expect(session.MaxJobTime).toBe("00.09:23:18");
    });
  });
});

describe("normalizeRepos — extended fields", () => {
  function makeRawRepoRow(
    overrides: Record<string, string | null> = {},
  ): Record<string, string | null> {
    return {
      Name: "LinuxHardened",
      IsImmutabilitySupported: "True",
      JobCount: "2",
      TotalSpace: "5.0",
      FreeSpace: "2.0",
      Type: "LinuxHardened",
      Host: "backup-server-01",
      Path: "/mnt/backups",
      MaxTasks: "4",
      IsPerVmBackupFiles: "True",
      IsDecompress: "False",
      AlignBlocks: "True",
      IsRotatedDrives: "False",
      FreeSpacePercent: "40",
      ...overrides,
    };
  }

  it("extracts Host as string", () => {
    const result = normalizeHealthcheck({ repos: [makeRawRepoRow()] });
    expect(result.repos[0].Host).toBe("backup-server-01");
  });

  it("extracts Path as string", () => {
    const result = normalizeHealthcheck({ repos: [makeRawRepoRow()] });
    expect(result.repos[0].Path).toBe("/mnt/backups");
  });

  it("extracts MaxTasks as number", () => {
    const result = normalizeHealthcheck({ repos: [makeRawRepoRow()] });
    expect(result.repos[0].MaxTasks).toBe(4);
  });

  it("extracts IsPerVmBackupFiles as boolean true", () => {
    const result = normalizeHealthcheck({ repos: [makeRawRepoRow()] });
    expect(result.repos[0].IsPerVmBackupFiles).toBe(true);
  });

  it("extracts IsDecompress as boolean false", () => {
    const result = normalizeHealthcheck({ repos: [makeRawRepoRow()] });
    expect(result.repos[0].IsDecompress).toBe(false);
  });

  it("extracts AlignBlocks as boolean true", () => {
    const result = normalizeHealthcheck({ repos: [makeRawRepoRow()] });
    expect(result.repos[0].AlignBlocks).toBe(true);
  });

  it("extracts IsRotatedDrives as boolean false", () => {
    const result = normalizeHealthcheck({ repos: [makeRawRepoRow()] });
    expect(result.repos[0].IsRotatedDrives).toBe(false);
  });

  it("extracts FreeSpacePercent as number", () => {
    const result = normalizeHealthcheck({ repos: [makeRawRepoRow()] });
    expect(result.repos[0].FreeSpacePercent).toBe(40);
  });

  it("sets Host to null when missing", () => {
    const result = normalizeHealthcheck({
      repos: [makeRawRepoRow({ Host: null })],
    });
    expect(result.repos[0].Host).toBeNull();
  });

  it("sets Path to null when missing", () => {
    const result = normalizeHealthcheck({
      repos: [makeRawRepoRow({ Path: null })],
    });
    expect(result.repos[0].Path).toBeNull();
  });

  it("sets MaxTasks to null when missing", () => {
    const result = normalizeHealthcheck({
      repos: [makeRawRepoRow({ MaxTasks: null })],
    });
    expect(result.repos[0].MaxTasks).toBeNull();
  });

  it("sets boolean fields to null when missing", () => {
    const result = normalizeHealthcheck({
      repos: [
        makeRawRepoRow({
          IsPerVmBackupFiles: null,
          IsDecompress: null,
          AlignBlocks: null,
          IsRotatedDrives: null,
        }),
      ],
    });
    expect(result.repos[0].IsPerVmBackupFiles).toBeNull();
    expect(result.repos[0].IsDecompress).toBeNull();
    expect(result.repos[0].AlignBlocks).toBeNull();
    expect(result.repos[0].IsRotatedDrives).toBeNull();
  });

  it("sets FreeSpacePercent to null when missing", () => {
    const result = normalizeHealthcheck({
      repos: [makeRawRepoRow({ FreeSpacePercent: null })],
    });
    expect(result.repos[0].FreeSpacePercent).toBeNull();
  });

  it("preserves existing fields alongside new fields", () => {
    const result = normalizeHealthcheck({ repos: [makeRawRepoRow()] });
    const repo = result.repos[0];
    expect(repo.Name).toBe("LinuxHardened");
    expect(repo.ImmutabilitySupported).toBe(true);
    expect(repo.TotalSpaceTB).toBe(5.0);
    expect(repo.FreeSpaceTB).toBe(2.0);
    expect(repo.Type).toBe("LinuxHardened");
  });
});

describe("normalizeJobSummary (via normalizeHealthcheck)", () => {
  it("parses well-formed rows and skips the Total Jobs aggregate row", () => {
    const result = normalizeHealthcheck({
      jobSummary: [
        { JobType: "Agent Backup", Count: "4" },
        { JobType: "Unmanaged Agent", Count: "1" },
        { JobType: "Total Jobs", Count: "5" },
      ],
    });

    expect(result.jobSummary).toHaveLength(2);
    expect(result.jobSummary[0]).toEqual({ JobType: "Agent Backup", Count: 4 });
    expect(result.jobSummary[1]).toEqual({
      JobType: "Unmanaged Agent",
      Count: 1,
    });
    expect(result.dataErrors).toHaveLength(0);
  });

  it("skips rows with missing or empty JobType and accumulates a DataError", () => {
    const result = normalizeHealthcheck({
      jobSummary: [
        { JobType: "", Count: "3" },
        { JobType: "Agent Backup", Count: "2" },
      ],
    });

    expect(result.jobSummary).toHaveLength(1);
    expect(result.jobSummary[0].JobType).toBe("Agent Backup");
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "jobSummary",
      field: "JobType",
    });
  });

  it("skips rows with non-numeric Count and accumulates a DataError", () => {
    const result = normalizeHealthcheck({
      jobSummary: [
        { JobType: "Agent Backup", Count: "not-a-number" },
        { JobType: "Unmanaged Agent", Count: "1" },
      ],
    });

    expect(result.jobSummary).toHaveLength(1);
    expect(result.jobSummary[0].JobType).toBe("Unmanaged Agent");
    expect(result.dataErrors).toHaveLength(1);
    expect(result.dataErrors[0]).toMatchObject({
      level: "Data Error",
      section: "jobSummary",
      field: "Count",
    });
  });

  it("returns empty array when jobSummary section is missing entirely", () => {
    const result = normalizeHealthcheck({});
    expect(result.jobSummary).toEqual([]);
    expect(result.dataErrors).toHaveLength(0);
  });
});

describe("normalizeHealthcheck data error details", () => {
  const job = (overrides: Record<string, string | null>) => ({
    JobName: "Nightly",
    JobType: "VMware Backup",
    Encrypted: "True",
    RepoName: "Repo1",
    ...overrides,
  });

  it("records a dropped row with the item's name", () => {
    const { jobInfo, dataErrors } = normalizeHealthcheck({
      jobInfo: [job({ RepoName: "" })],
    });

    expect(jobInfo).toHaveLength(0);
    expect(dataErrors).toEqual([
      expect.objectContaining({
        kind: "dropped-row",
        itemName: "Nightly",
        field: "RepoName",
      }),
    ]);
  });

  it("records an unreadable value with the item's name and keeps the row", () => {
    const { jobInfo, dataErrors } = normalizeHealthcheck({
      jobInfo: [job({ RetainDays: "fourteen" })],
    });

    expect(jobInfo).toHaveLength(1);
    expect(dataErrors).toEqual([
      expect.objectContaining({
        kind: "unreadable-value",
        itemName: "Nightly",
        field: "RetainDays",
      }),
    ]);
  });

  it("leaves the item name out when the name itself is missing", () => {
    const { dataErrors } = normalizeHealthcheck({
      jobInfo: [job({ JobName: " " })],
    });

    expect(dataErrors).toHaveLength(1);
    expect(dataErrors[0]).not.toHaveProperty("itemName");
  });

  it("doesn't count a replication job with no name as dropped", () => {
    const { jobInfo, dataErrors } = normalizeHealthcheck({
      jobInfo: [job({ JobName: "", JobType: "VMware Replication" })],
    });

    expect(jobInfo).toHaveLength(0);
    expect(dataErrors).toEqual([]);
  });

  it("leaves the item name out when the row isn't an object", () => {
    const { dataErrors } = normalizeHealthcheck({
      repos: [null as unknown as Record<string, string>],
    });

    expect(dataErrors).toHaveLength(1);
    expect(dataErrors[0]).toMatchObject({ kind: "dropped-row", field: "_row" });
    expect(dataErrors[0]).not.toHaveProperty("itemName");
  });

  it("names items in every section that has a name column", () => {
    const { dataErrors } = normalizeHealthcheck(
      {
        backupServer: [{ Name: "VBR-01", Version: "" }],
        securitySummary: [{ BackupFileEncryptionEnabled: "" }],
        Licenses: [{ Edition: "Enterprise", Status: "" }],
        jobSummary: [{ JobType: "File Backup", Count: "" }],
        sobr: [{ Name: "SOBR-01" }],
        extents: [{ Name: "Extent-01" }],
        capextents: [{ Name: "Cap-01" }],
        archextents: [{ Name: "Arch-01", SobrName: "SOBR-01" }],
        repos: [{ Name: "Repo-01" }],
      },
      [{ JobName: "Nightly", AvgChangeRate: "n/a" }],
    );

    expect(
      Object.fromEntries(dataErrors.map((e) => [e.section, e.itemName])),
    ).toEqual({
      backupServer: "VBR-01",
      securitySummary: undefined,
      Licenses: undefined,
      jobSessionSummaryByJob: "Nightly",
      jobSummary: "File Backup",
      sobr: "SOBR-01",
      extents: "Extent-01",
      capextents: "Cap-01",
      archextents: "Arch-01",
      repos: "Repo-01",
    });
  });

  it("never puts the raw cell value in the reason", () => {
    const { dataErrors } = normalizeHealthcheck(
      {
        jobInfo: [job({ RetainDays: "SECRET" })],
        jobSummary: [{ JobType: "File Backup", Count: "SECRET" }],
      },
      [{ JobName: "Nightly", AvgDedupRatio: "SECRETx", AvgCompressRatio: "x" }],
    );

    expect(dataErrors.map((e) => e.reason)).toEqual([
      "Invalid numeric value",
      "Invalid numeric value",
      "Invalid numeric value",
      "Invalid numeric value",
    ]);
  });
});
