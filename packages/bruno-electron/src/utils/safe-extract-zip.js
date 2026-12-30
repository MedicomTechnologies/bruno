const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

const isInsideDir = (dir, candidate) => {
  const base = path.resolve(dir);
  const resolved = path.resolve(candidate);
  return resolved === base || resolved.startsWith(base + path.sep);
};

// extract-zip follows symlink entries and has no patched release. adm-zip writes
// entry bytes only, so a symlink entry cannot point a write outside the directory.
const extractZipSafely = (zipFilePath, destination) => {
  const zip = new AdmZip(zipFilePath);
  const resolvedDestination = path.resolve(destination);

  for (const entry of zip.getEntries()) {
    const normalized = entry.entryName.replace(/\\/g, '/');
    const escapes = path.posix.isAbsolute(normalized) || normalized.split('/').includes('..');
    if (escapes || !isInsideDir(resolvedDestination, path.join(resolvedDestination, entry.entryName))) {
      throw new Error(`ZIP entry escapes the extract directory: ${entry.entryName}`);
    }
  }

  zip.extractAllTo(resolvedDestination, true);
};

const assertNoExternalSymlinks = (dir, rootDir = dir) => {
  const baseDir = path.resolve(rootDir);
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isSymbolicLink() && !isInsideDir(baseDir, fs.realpathSync(fullPath))) {
      throw new Error(`The ZIP file contains a symlink that points outside the extract directory: ${entry.name}`);
    }
    if (entry.isDirectory() && !entry.isSymbolicLink()) {
      assertNoExternalSymlinks(fullPath, baseDir);
    }
  }
};

module.exports = {
  extractZipSafely,
  assertNoExternalSymlinks
};
