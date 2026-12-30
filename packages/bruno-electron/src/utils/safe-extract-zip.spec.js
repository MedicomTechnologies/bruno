const fs = require('fs');
const os = require('os');
const path = require('path');
const AdmZip = require('adm-zip');
const { extractZipSafely, assertNoExternalSymlinks } = require('./safe-extract-zip');

describe('extractZipSafely', () => {
  let workDir;

  beforeEach(() => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bruno-safe-zip-'));
  });

  afterEach(() => {
    fs.rmSync(workDir, { recursive: true, force: true });
  });

  it('extracts a nested collection file', () => {
    const zipPath = path.join(workDir, 'orders.zip');
    const destination = path.join(workDir, 'out');
    fs.mkdirSync(destination);
    const zip = new AdmZip();
    zip.addFile('orders/bruno.json', Buffer.from('{"name":"Orders"}'));
    zip.writeZip(zipPath);

    extractZipSafely(zipPath, destination);

    expect(fs.readFileSync(path.join(destination, 'orders', 'bruno.json'), 'utf8')).toBe('{"name":"Orders"}');
  });

  it('keeps a parent-path entry inside the extract directory', () => {
    const zipPath = path.join(workDir, 'escape.zip');
    const destination = path.join(workDir, 'out');
    fs.mkdirSync(destination);
    const zip = new AdmZip();
    zip.addFile('../outside.txt', Buffer.from('escaped'));
    zip.writeZip(zipPath);

    extractZipSafely(zipPath, destination);

    expect(fs.existsSync(path.join(workDir, 'outside.txt'))).toBe(false);
    expect(fs.readFileSync(path.join(destination, 'outside.txt'), 'utf8')).toBe('escaped');
  });
});

describe('assertNoExternalSymlinks', () => {
  let workDir;

  beforeEach(() => {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bruno-safe-zip-links-'));
  });

  afterEach(() => {
    fs.rmSync(workDir, { recursive: true, force: true });
  });

  it('accepts a directory with no symlinks', () => {
    fs.writeFileSync(path.join(workDir, 'bruno.json'), '{}');

    expect(() => assertNoExternalSymlinks(workDir)).not.toThrow();
  });

  it('refuses a symlink nested under an extracted folder that points outside', () => {
    const nested = path.join(workDir, 'orders');
    const outside = path.join(os.tmpdir(), `bruno-zip-outside-${Date.now()}`);
    fs.mkdirSync(nested);
    fs.writeFileSync(outside, 'secret');
    fs.symlinkSync(outside, path.join(nested, 'secret.txt'));

    expect(() => assertNoExternalSymlinks(workDir)).toThrow('points outside');
    fs.rmSync(outside, { force: true });
  });
});
