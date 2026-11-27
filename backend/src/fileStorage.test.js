import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  resolveSafeFolder,
  saveUploadedBuffer,
  listFolderFiles,
} from './fileStorage.js';

test('resolveSafeFolder maps ERP aliases to KVM1 folders and blocks traversal', () => {
  assert.equal(resolveSafeFolder('criticare/pod'), 'chalan');
  assert.equal(resolveSafeFolder('criticare/products'), 'products');
  assert.equal(resolveSafeFolder('criticare/profiles'), 'userProfilePhoto');
  assert.equal(resolveSafeFolder('criticare/installation-reports'), 'deliveryTaskPdf');
  assert.equal(resolveSafeFolder('billImage'), 'billImage');
  assert.equal(resolveSafeFolder('../../etc/passwd'), 'etc/passwd');
});

test('saveUploadedBuffer stores images and PDFs on disk and lists them', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'criticare-upload-test-'));
  const prev = process.env.UPLOAD_DIR;
  process.env.UPLOAD_DIR = tmpDir;
  try {
    const savedImg = await saveUploadedBuffer({
      buffer: Buffer.from('fake-png-data'),
      folder: 'criticare/pod',
      originalName: 'pod-photo.png',
      contentType: 'image/png',
    });
    assert.equal(savedImg.folder, 'chalan');
    assert.ok(savedImg.relativePath.startsWith('/uploads/chalan/'));
    assert.equal(savedImg.resourceType, 'image');

    const files = await listFolderFiles('chalan');
    assert.equal(files.length, 1);
    assert.equal(files[0].name, savedImg.filename);

    await assert.rejects(
      () =>
        saveUploadedBuffer({
          buffer: Buffer.from('bad'),
          folder: 'chalan',
          originalName: 'shell.php',
          contentType: 'application/x-php',
        }),
      /Only JPG, PNG, WEBP, GIF images and PDF files/,
    );

    await assert.rejects(
      () =>
        saveUploadedBuffer({
          buffer: Buffer.from('not-a-pdf'),
          folder: 'career-resumes',
          originalName: 'photo.jpg',
          contentType: 'image/jpeg',
          pdfOnly: true,
        }),
      /Only PDF files/,
    );
  } finally {
    if (prev === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = prev;
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
