// Preserve the CommonJS glob 7 API (callable callback, glob.sync, hasMagic, Glob)
// expected by exceljs -> archiver -> archiver-utils while delegating execution
// to glob 14's patched engine (GHSA-c6wh-w8c3-cv3g).
// eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded by CommonJS archive dependencies
const glob14 = require("glob");

const ALLOWED_GLOB14_OPTION_KEYS = new Set([
  "absolute",
  "allowWindowsEscape",
  "cwd",
  "dot",
  "dotRelative",
  "follow",
  "fs",
  "ignore",
  "includeChildMatches",
  "magicalBraces",
  "mark",
  "matchBase",
  "maxDepth",
  "nobrace",
  "nocase",
  "nodir",
  "noext",
  "noglobstar",
  "normalize",
  "platform",
  "posix",
  "realpath",
  "root",
  "scurry",
  "signal",
  "stat",
  "windowsPathsNoEscape",
  "withFileTypes",
]);

function normalizeOptions(options) {
  const normalized = {};
  if (options && typeof options === "object") {
    for (const key of Object.keys(options)) {
      if (ALLOWED_GLOB14_OPTION_KEYS.has(key) && options[key] !== undefined) {
        normalized[key] = options[key];
      }
    }
  }
  return normalized;
}

function finalizeMatches(matches, pattern, options) {
  let list = Array.isArray(matches) ? matches : [];
  if (!options?.withFileTypes && options?.posix !== false) {
    list = list.map((entry) =>
      typeof entry === "string" ? entry.replace(/\\/g, "/") : entry,
    );
  }
  if (options && options.nonull && list.length === 0) {
    return Array.isArray(pattern) ? [...pattern] : [pattern];
  }
  return list;
}

function legacyGlob(pattern, options, cb) {
  let opts = options;
  let callback = cb;
  if (typeof opts === "function") {
    callback = opts;
    opts = {};
  }

  const normalized = normalizeOptions(opts);
  const promise = glob14
    .glob(pattern, normalized)
    .then((matches) => finalizeMatches(matches, pattern, opts));

  if (typeof callback === "function") {
    promise.then(
      (matches) => callback(null, matches),
      (error) => callback(error),
    );
    return undefined;
  }

  return promise;
}

function legacyGlobSync(pattern, options) {
  const normalized = normalizeOptions(options);
  const matches = glob14.globSync(pattern, normalized);
  return finalizeMatches(matches, pattern, options);
}

class LegacyGlob extends glob14.Glob {
  constructor(pattern, options) {
    super(pattern, normalizeOptions(options));
  }
}

module.exports = Object.assign(legacyGlob, {
  glob: legacyGlob,
  sync: legacyGlobSync,
  globSync: legacyGlobSync,
  hasMagic: (pattern, options) => glob14.hasMagic(pattern, normalizeOptions(options)),
  Glob: LegacyGlob,
  GlobSync: LegacyGlob,
});
