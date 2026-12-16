import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { formatAuditLogDateTime, LogsTable } from "@/components/admin/logs-table";
import type { AuditLogRow } from "@/lib/services/audit-logs";

describe("LogsTable — hydration-safe Vietnam timestamp formatting", () => {
  const sampleIso = "2026-11-08T03:31:06.000Z";

  it("formats timestamps in Asia/Ho_Chi_Minh regardless of host process TZ", () => {
    const formatted = formatAuditLogDateTime(sampleIso);
    // 03:31:06 UTC === 10:31:06 UTC+7 (Asia/Ho_Chi_Minh)
    expect(formatted).toContain("10:31:06");
    expect(formatted).toContain("08/11/2026");
  });

  it("renders Vietnam time inside SSR markup for LogsTable rows", () => {
    const row: AuditLogRow = {
      id: "log-1",
      organizationId: "org-1",
      createdAt: sampleIso,
      actorId: "user-1",
      actorRole: "admin",
      actorName: "Quản trị viên",
      actorEmail: "admin@hrpartner.vn",
      deletedActorId: null,
      action: "create_contract",
      targetKind: "contract",
      targetId: "12345678-1234-4123-8123-1234567890ab",
      metadata: { contractNumber: "HD-2026-01" },
    };

    const html = renderToStaticMarkup(React.createElement(LogsTable, { rows: [row] }));
    expect(html).toContain("10:31:06");
    expect(html).toContain("08/11/2026");
    expect(html).not.toContain("03:31:06");
  });
});
