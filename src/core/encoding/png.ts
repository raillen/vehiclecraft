// Minimal headless PNG (RGBA8) encoder for baking textures into GLB without DOM or zlib.
// shortcut: deflate uses stored (uncompressed) blocks, so files are ~raw size; upgrade to
// CompressionStream('deflate') in an async export path when GLB size matters.

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array, start = 0, end = bytes.length): number {
  let crc = 0xffffffff;
  for (let i = start; i < end; i += 1) {
    crc = (CRC_TABLE[(crc ^ (bytes[i] ?? 0)) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (let i = 0; i < bytes.length; i += 1) {
    a = (a + (bytes[i] ?? 0)) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

function zlibStored(raw: Uint8Array): Uint8Array {
  const maxBlock = 65535;
  const blockCount = Math.max(1, Math.ceil(raw.length / maxBlock));
  const out = new Uint8Array(2 + raw.length + blockCount * 5 + 4);
  out[0] = 0x78;
  out[1] = 0x01;
  let cursor = 2;
  for (let block = 0; block < blockCount; block += 1) {
    const start = block * maxBlock;
    const length = Math.min(maxBlock, raw.length - start);
    out[cursor] = block === blockCount - 1 ? 1 : 0;
    out[cursor + 1] = length & 0xff;
    out[cursor + 2] = (length >>> 8) & 0xff;
    out[cursor + 3] = ~length & 0xff;
    out[cursor + 4] = (~length >>> 8) & 0xff;
    cursor += 5;
    out.set(raw.subarray(start, start + length), cursor);
    cursor += length;
  }
  const checksum = adler32(raw);
  out[cursor] = (checksum >>> 24) & 0xff;
  out[cursor + 1] = (checksum >>> 16) & 0xff;
  out[cursor + 2] = (checksum >>> 8) & 0xff;
  out[cursor + 3] = checksum & 0xff;
  return out;
}

function writeChunk(target: number[], type: string, data: Uint8Array): void {
  const chunk = new Uint8Array(8 + data.length + 4);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i += 1) chunk[4 + i] = type.charCodeAt(i);
  chunk.set(data, 8);
  view.setUint32(8 + data.length, crc32(chunk, 4, 8 + data.length));
  for (const byte of chunk) target.push(byte);
}

export function encodePngRgba(width: number, height: number, rgba: Uint8ClampedArray): Uint8Array {
  if (rgba.length !== width * height * 4) {
    throw new RangeError('RGBA buffer size does not match width × height × 4.');
  }
  const raw = new Uint8Array((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter: none
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), rowStart + 1);
  }
  const header = new Uint8Array(13);
  const headerView = new DataView(header.buffer);
  headerView.setUint32(0, width);
  headerView.setUint32(4, height);
  header[8] = 8; // bit depth
  header[9] = 6; // color type RGBA
  const bytes: number[] = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  writeChunk(bytes, 'IHDR', header);
  writeChunk(bytes, 'IDAT', zlibStored(raw));
  writeChunk(bytes, 'IEND', new Uint8Array(0));
  return Uint8Array.from(bytes);
}
