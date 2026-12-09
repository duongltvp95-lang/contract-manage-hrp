import { createRequire } from "node:module";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { afterAll, describe, expect, it } from "vitest";
import ExcelJS from "exceljs";

const require = createRequire(import.meta.url);
const exceljsRequire = createRequire(require.resolve("exceljs/package.json"));
const archiverRequire = createRequire(exceljsRequire.resolve("archiver/package.json"));
const archiverUtilsPath = archiverRequire.resolve("archiver-utils/package.json");
const archiverUtilsRequire = createRequire(archiverUtilsPath);
const archiverUtils = archiverRequire("archiver-utils");
const legacyGlob = archiverUtilsRequire("glob");
const match = require("../../packages/minimatch-compat/index.cjs");
const fixtureDir = mkdtempSync(join(tmpdir(), "hrp-dependency-compat-"));
afterAll(() => rmSync(fixtureDir, { recursive: true, force: true }));

describe("patched ExcelJS dependency compatibility", () => {
  it("preserves callable CommonJS, match helpers and defaulted matchers", () => {
    expect(match("reports/a.xlsx", "**/*.xlsx")).toBe(true);
    expect(match.match(["a.pdf", "a.xlsx"], "*.xlsx")).toEqual(["a.xlsx"]);
    expect(new match.Minimatch("*.xlsx").match("a.xlsx")).toBe(true);
    expect(match.defaults({ nocase: true })("A.XLSX", "*.xlsx")).toBe(true);
  });

  it("supports real glob directory traversal and archiver-utils expansion via patched glob 14", async () => {
    mkdirSync(join(fixtureDir, "nested"), { recursive: true });
    writeFileSync(join(fixtureDir, "nested", "report.txt"), "HRP regression fixture");
    writeFileSync(join(fixtureDir, "ignore.pdf"), "fixture");

    expect(legacyGlob.sync("**/*.txt", { cwd: fixtureDir, nodir: true })).toEqual([
      "nested/report.txt",
    ]);
    expect(
      archiverUtils.file.expand(
        { cwd: fixtureDir, nodir: true, filter: "isFile" },
        ["**/*", "!*.pdf"],
      ),
    ).toEqual(["nested/report.txt"]);

    const callbackMatches = await new Promise<string[]>((resolve, reject) => {
      legacyGlob("**/*.txt", { cwd: fixtureDir, nodir: true }, (err: Error | null, files: string[]) => {
        if (err) reject(err);
        else resolve(files);
      });
    });
    expect(callbackMatches).toEqual(["nested/report.txt"]);
    expect(legacyGlob.hasMagic("**/*.txt")).toBe(true);
    expect(legacyGlob.sync("missing-*.txt", { cwd: fixtureDir, nonull: true })).toEqual([
      "missing-*.txt",
    ]);
  });

  it("round-trips Excel data bars through the patched CommonJS UUID implementation", async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Đối tác");
    sheet.addRows([[10], [20]]);
    sheet.addConditionalFormatting({ ref: "A1:A2", rules: [{ type: "dataBar", priority: 1,
      cfvo: [{ type: "min" }, { type: "max" }] }] });
    const buffer = await workbook.xlsx.writeBuffer();
    const loaded = new ExcelJS.Workbook();
    await loaded.xlsx.load(buffer);
    expect(loaded.getWorksheet("Đối tác")?.getCell("A2").value).toBe(20);
  });

  it("round-trips streaming ExcelJS WorkbookWriter (archiver) and WorkbookReader (unzipper 0.12.5)", async () => {
    const chunks: Buffer[] = [];
    const output = new PassThrough();
    output.on("data", (chunk: Buffer) => chunks.push(Buffer.from(chunk)));

    const writer = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: output });
    const sheet = writer.addWorksheet("Hợp đồng");
    sheet.addRow(["Số HĐ", "Đối tác"]).commit();
    sheet.addRow(["HD-2026-01", "Công ty TNHH HRP Việt Nam"]).commit();
    await writer.commit();

    const zippedBuffer = Buffer.concat(chunks);
    expect(zippedBuffer.subarray(0, 2).toString("utf8")).toBe("PK");

    const input = new PassThrough();
    input.end(zippedBuffer);
    const reader = new ExcelJS.stream.xlsx.WorkbookReader(input, {
      worksheets: "emit",
      sharedStrings: "cache",
    });

    const parsedRows: Array<Array<unknown>> = [];
    for await (const worksheetReader of reader) {
      for await (const row of worksheetReader) {
        parsedRows.push((row.values as Array<unknown>).slice(1));
      }
    }

    expect(parsedRows).toEqual([
      ["Số HĐ", "Đối tác"],
      ["HD-2026-01", "Công ty TNHH HRP Việt Nam"],
    ]);
  });
});
