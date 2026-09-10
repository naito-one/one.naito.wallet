#!/usr/bin/env node
// Extracts one version's section from CHANGELOG.md (Keep a Changelog format) for use as GitHub Release notes
// Usage: node scripts/get-release-notes.mjs <version> <output-file>

import { readFileSync, writeFileSync } from "node:fs";

const [, , version, outputFile] = process.argv;

if (!version || !outputFile) {
  console.error("Usage: get-release-notes.mjs <version> <output-file>");
  process.exit(1);
}

const changelog = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
const lines = changelog.split("\n");

const headingRe = new RegExp(`^##\\s+\\[${version.replace(/\./g, "\\.")}\\]`);
const startIndex = lines.findIndex((line) => headingRe.test(line));

if (startIndex === -1) {
  console.error(
    `No CHANGELOG.md entry found for version ${version} — add one under "## [${version}] - YYYY-MM-DD" before releasing.`,
  );
  process.exit(1);
}

let endIndex = lines.findIndex((line, i) => i > startIndex && line.startsWith("## "));
if (endIndex === -1) endIndex = lines.length;

const body = lines.slice(startIndex + 1, endIndex).join("\n").trim();

if (!body) {
  console.error(`CHANGELOG.md's "## [${version}]" section is empty — add at least one entry before releasing.`);
  process.exit(1);
}

writeFileSync(outputFile, body + "\n");
