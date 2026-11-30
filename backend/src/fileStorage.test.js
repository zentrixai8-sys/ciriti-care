import test from 'node:test';
import assert from 'node:assert/strict';
import { createUploadHandler, isCloudinaryAssetUrl, resolveSafeFolder, saveUploadedBuffer } from './fileStorage.js';

const env = { CLOUDINARY_CLOUD_NAME: 'example-account', CLOUDINARY_UPLOAD_PRESET: 'example-preset' };
const cdn = 'https://res.cloudinary.com/example-account/';
const image = Buffer.from('test image bytes');
const pdf = Buffer.from('%PDF-1.4\ntest pdf');
const asset = (type, name) => ({ secure_url: cdn + type + '/upload/v1/criticare/' + name, public_id: 'criticare/' + name });

test('resolveSafeFolder maps ERP aliases and sanitizes traversal segments', () => {
  assert.equal(resolveSafeFolder('criticare/pod'), 'chalan');
  assert.equal(resolveSafeFolder('criticare/products'), 'products');
  assert.equal(resolveSafeFolder('criticare/profiles'), 'userProfilePhoto');
  assert.equal(resolveSafeFolder('criticare/installation-reports'), 'deliveryTaskPdf');
  assert.equal(resolveSafeFolder('../../etc/passwd'), 'etc/passwd');
});

test('uploads images and raw PDFs with the backend Cloudinary configuration', async () => {
  const request = async (url, options) => {
    const isPdf = url.endsWith('/raw/upload');
    assert.equal(url, 'https://api.cloudinary.com/v1_1/example-account/' + (isPdf ? 'raw' : 'image') + '/upload');
    assert.equal(options.method, 'POST');
    assert.equal(options.body.get('folder'), isPdf ? 'criticare/career-resumes' : 'criticare/chalan');
    assert.equal(options.body.get('upload_preset'), env.CLOUDINARY_UPLOAD_PRESET);
    const file = options.body.get('file');
    assert.deepEqual(Buffer.from(await file.arrayBuffer()), isPdf ? pdf : image);
    return Response.json(isPdf ? asset('raw', 'resume.pdf') : asset('image', 'photo.png'));
  };
  const photo = await saveUploadedBuffer({ buffer: image, folder: 'criticare/pod', originalName: 'photo.png' }, { request, env });
  assert.equal(photo.resourceType, 'image');
  assert.equal(photo.url, asset('image', 'photo.png').secure_url);
  const resume = await saveUploadedBuffer({ buffer: pdf, folder: 'career-resumes', originalName: 'resume.pdf', pdfOnly: true }, { request, env });
  assert.equal(resume.resourceType, 'raw');
  assert.equal(resume.url, asset('raw', 'resume.pdf').secure_url);
  assert.equal(resume.relativePath, undefined);
});

test('uses server credentials when present and rejects untrusted delivery URLs', async () => {
  const request = async (_url, options) => {
    assert.equal(options.headers.Authorization, 'Basic ' + Buffer.from('key:secret').toString('base64'));
    assert.equal(options.body.get('upload_preset'), null);
    return Response.json({ secure_url: 'https://res.cloudinary.com/other-account/image/upload/photo.png', public_id: 'photo' });
  };
  await assert.rejects(() => saveUploadedBuffer({ buffer: image, folder: 'general', originalName: 'photo.png' }, {
    request, env: { ...env, CLOUDINARY_API_KEY: 'key', CLOUDINARY_API_SECRET: 'secret' },
  }), { status: 502 });
  assert.equal(isCloudinaryAssetUrl(cdn + 'image/upload/v1/test.png', 'image', env.CLOUDINARY_CLOUD_NAME), true);
  assert.equal(isCloudinaryAssetUrl(cdn + 'image/upload/v1/test.png', 'raw', env.CLOUDINARY_CLOUD_NAME), false);
});

test('invalid files and missing Cloudinary configuration fail before any upload', async () => {
  const request = async () => assert.fail('Unexpected remote request');
  await assert.rejects(() => saveUploadedBuffer({ buffer: image, originalName: 'photo.png' }, { request, env: {} }), { status: 503 });
  await assert.rejects(() => saveUploadedBuffer({ buffer: image, originalName: 'photo.png', pdfOnly: true }, { request, env }), /Only PDF files/);
  await assert.rejects(() => saveUploadedBuffer({ buffer: image, originalName: 'photo.pdf' }, { request, env }), /not a valid PDF/);
  await assert.rejects(() => saveUploadedBuffer({ buffer: image, originalName: 'file.php' }, { request, env }), /Only JPG/);
});

test('upload handler saves the URL and metadata in MongoDB and forces the public resume folder', async () => {
  const saved = { url: asset('raw', 'resume.pdf').secure_url, folder: 'career-resumes', filename: 'resume.pdf', publicId: 'resume.pdf', bytes: 12, resourceType: 'raw' };
  let record;
  const upload = async (input) => {
    assert.equal(input.folder, 'career-resumes');
    assert.equal(input.pdfOnly, true);
    return saved;
  };
  const database = async () => ({ collection: name => {
    assert.equal(name, 'erp_upload_links');
    return { insertOne: async doc => { record = doc; } };
  } });
  const handler = createUploadHandler({ defaultFolder: 'career-resumes', pdfOnly: true, upload, database });
  const response = { status(code) { this.code = code; return this; }, json(payload) { this.payload = payload; } };
  await handler({ query: { folder: 'other', filename: 'resume.pdf' }, get: () => 'application/pdf', body: pdf }, response);
  assert.equal(response.code, 201);
  assert.equal(response.payload.url, record.url);
  assert.equal(record.publicId, saved.publicId);
  assert.equal(record.isPdf, true);
  assert.equal(record.buffer, undefined);
});
