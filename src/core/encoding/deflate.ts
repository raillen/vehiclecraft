// Headless zlib stream encoder (RFC 1950/1951) for baked textures: LZ77 with hash chains over a 32 KiB window plus
// one dynamic Huffman block. Deterministic and synchronous, so the same pixels always give the same bytes.
// shortcut: a single Huffman block per stream, split it if one image ever mixes regions with very different statistics.

const WINDOW = 32768;
const HASH_BITS = 15;
const MAX_CHAIN = 24;
const MIN_MATCH = 3;
const MAX_MATCH = 258;
/** A 3-byte match this far back costs more distance bits than the three literals it replaces (same cut as zlib). */
const MIN_MATCH_MAX_DISTANCE = 4096;

const END_OF_BLOCK = 256;
const FIRST_LENGTH_SYMBOL = 257;
const LITERAL_LENGTH_SYMBOLS = 286;
const DISTANCE_SYMBOLS = 30;
const CODE_LENGTH_SYMBOLS = 19;
const MAX_CODE_BITS = 15;
const MAX_CODE_LENGTH_BITS = 7;

const LENGTH_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LENGTH_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DISTANCE_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DISTANCE_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
/** Transmission order of the code-length alphabet (RFC 1951 §3.2.7). */
const CODE_LENGTH_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/** Run-length symbols of the code-length alphabet, longest run first. */
const ZERO_RUNS = [
  { symbol: 18, minimum: 11, maximum: 138, extraBits: 7 },
  { symbol: 17, minimum: 3, maximum: 10, extraBits: 3 },
] as const;
const REPEAT_RUNS = [{ symbol: 16, minimum: 3, maximum: 6, extraBits: 2 }] as const;

class BitWriter {
  private bytes: Uint8Array = new Uint8Array(1 << 16);
  private length = 0;
  private bitBuffer = 0;
  private bitCount = 0;

  writeBits(value: number, count: number): void {
    this.bitBuffer |= value << this.bitCount;
    this.bitCount += count;
    while (this.bitCount >= 8) {
      this.pushByte(this.bitBuffer & 0xff);
      this.bitBuffer >>>= 8;
      this.bitCount -= 8;
    }
  }

  writeSymbol(code: HuffmanCode, symbol: number): void {
    this.writeBits(code.codes[symbol] ?? 0, code.lengths[symbol] ?? 0);
  }

  /** Pads to a byte boundary and returns everything written so far. */
  finish(): Uint8Array {
    if (this.bitCount > 0) this.pushByte(this.bitBuffer & 0xff);
    this.bitBuffer = 0;
    this.bitCount = 0;
    return this.bytes.slice(0, this.length);
  }

  private pushByte(byte: number): void {
    if (this.length === this.bytes.length) {
      const grown = new Uint8Array(this.bytes.length * 2);
      grown.set(this.bytes);
      this.bytes = grown;
    }
    this.bytes[this.length] = byte;
    this.length += 1;
  }
}

/** Prefix code; `codes` are stored bit-reversed because deflate packs bits LSB-first. */
interface HuffmanCode {
  readonly lengths: Uint8Array;
  readonly codes: Uint16Array;
}

/** LZ77 output: a literal has distance 0 and its byte in `values`; a match has its length there. */
interface TokenStream {
  readonly values: Uint16Array;
  readonly distances: Uint16Array;
  readonly count: number;
}

class MatchFinder {
  /** Distance of the last match returned by `findLongest`. */
  distance = 0;
  private readonly head = new Int32Array(1 << HASH_BITS).fill(-1);
  private readonly previous = new Int32Array(WINDOW).fill(-1);

  constructor(private readonly raw: Uint8Array) {}

  insert(position: number): void {
    if (position + MIN_MATCH > this.raw.length) return;
    const hash = this.hashAt(position);
    this.previous[position % WINDOW] = this.head[hash] ?? -1;
    this.head[hash] = position;
  }

  /** Length of the longest worthwhile match at `position`, or 0. */
  findLongest(position: number): number {
    this.distance = 0;
    if (position + MIN_MATCH > this.raw.length) return 0;
    const limit = Math.min(MAX_MATCH, this.raw.length - position);
    let bestLength = 0;
    let candidate = this.head[this.hashAt(position)] ?? -1;
    for (let chain = 0; chain < MAX_CHAIN && candidate >= 0 && position - candidate <= WINDOW; chain += 1) {
      const length = this.matchLength(candidate, position, limit);
      if (length > bestLength) {
        bestLength = length;
        this.distance = position - candidate;
        if (length === limit) break;
      }
      candidate = this.previous[candidate % WINDOW] ?? -1;
    }
    if (bestLength < MIN_MATCH) return 0;
    return bestLength === MIN_MATCH && this.distance > MIN_MATCH_MAX_DISTANCE ? 0 : bestLength;
  }

  private matchLength(candidate: number, position: number, limit: number): number {
    let length = 0;
    while (length < limit && this.raw[candidate + length] === this.raw[position + length]) length += 1;
    return length;
  }

  private hashAt(position: number): number {
    const key = ((this.raw[position] ?? 0) << 10) ^ ((this.raw[position + 1] ?? 0) << 5) ^ (this.raw[position + 2] ?? 0);
    return Math.imul(key, 2654435761) >>> (32 - HASH_BITS);
  }
}

function tokenize(raw: Uint8Array): TokenStream {
  const values = new Uint16Array(raw.length);
  const distances = new Uint16Array(raw.length);
  const finder = new MatchFinder(raw);
  let count = 0;
  let position = 0;
  while (position < raw.length) {
    const matchLength = finder.findLongest(position);
    values[count] = matchLength > 0 ? matchLength : (raw[position] ?? 0);
    distances[count] = matchLength > 0 ? finder.distance : 0;
    count += 1;
    const end = position + Math.max(1, matchLength);
    for (; position < end; position += 1) finder.insert(position);
  }
  return { values, distances, count };
}

function findBaseIndex(table: readonly number[], value: number): number {
  let index = table.length - 1;
  while (index > 0 && (table[index] ?? 0) > value) index -= 1;
  return index;
}

/** Depth of every leaf in the Huffman tree of `symbols`, which must be sorted by ascending frequency. */
function leafDepths(symbols: readonly number[], frequencies: Uint32Array): Uint8Array {
  const leafCount = symbols.length;
  const nodeCount = 2 * leafCount - 1;
  const weights = new Float64Array(nodeCount);
  const parents = new Int32Array(nodeCount);
  symbols.forEach((symbol, leaf) => { weights[leaf] = frequencies[symbol] ?? 0; });
  let nextLeaf = 0;
  let nextInner = leafCount;
  for (let node = leafCount; node < nodeCount; node += 1) {
    // Leaves and inner nodes are both already in ascending weight, so the lightest is one of the two queue heads.
    for (let child = 0; child < 2; child += 1) {
      const takeLeaf = nextLeaf < leafCount && (nextInner >= node || (weights[nextLeaf] ?? 0) <= (weights[nextInner] ?? 0));
      const lightest = takeLeaf ? nextLeaf++ : nextInner++;
      weights[node] = (weights[node] ?? 0) + (weights[lightest] ?? 0);
      parents[lightest] = node;
    }
  }
  const depths = new Uint8Array(nodeCount);
  for (let node = nodeCount - 2; node >= 0; node -= 1) depths[node] = (depths[parents[node] ?? 0] ?? 0) + 1;
  return depths.subarray(0, leafCount);
}

/** Code length per symbol, never above `maximumBits`: halving the frequencies flattens a tree that came out too deep. */
function codeLengths(frequencies: Uint32Array, maximumBits: number): Uint8Array {
  const lengths = new Uint8Array(frequencies.length);
  const weight = (symbol: number): number => frequencies[symbol] ?? 0;
  const symbols = [...frequencies.keys()].filter((symbol) => weight(symbol) > 0).sort((a, b) => weight(a) - weight(b) || a - b);
  if (symbols.length === 1) {
    lengths[symbols[0] ?? 0] = 1;
    return lengths;
  }
  const depths = leafDepths(symbols, frequencies);
  // The rarest symbol is the first leaf and always sits at the deepest level.
  if ((depths[0] ?? 0) > maximumBits) return codeLengths(frequencies.map((frequency) => Math.ceil(frequency / 2)), maximumBits);
  symbols.forEach((symbol, leaf) => { lengths[symbol] = depths[leaf] ?? 0; });
  return lengths;
}

function reverseBits(value: number, count: number): number {
  let reversed = 0;
  for (let bit = 0; bit < count; bit += 1) reversed |= ((value >>> bit) & 1) << (count - 1 - bit);
  return reversed;
}

/** Canonical codes from the lengths alone (RFC 1951 §3.2.2), which is all the decoder receives. */
function buildHuffmanCode(frequencies: Uint32Array, maximumBits: number): HuffmanCode {
  const lengths = codeLengths(frequencies, maximumBits);
  const codes = new Uint16Array(lengths.length);
  let nextCode = 0;
  for (let length = 1; length <= maximumBits; length += 1) {
    nextCode <<= 1;
    lengths.forEach((symbolLength, symbol) => {
      if (symbolLength !== length) return;
      codes[symbol] = reverseBits(nextCode, length);
      nextCode += 1;
    });
  }
  return { lengths, codes };
}

interface BlockCodes {
  readonly literalLength: HuffmanCode;
  readonly distance: HuffmanCode;
}

function buildBlockCodes(tokens: TokenStream): BlockCodes {
  const literalLengthFrequencies = new Uint32Array(LITERAL_LENGTH_SYMBOLS);
  const distanceFrequencies = new Uint32Array(DISTANCE_SYMBOLS);
  const increment = (frequencies: Uint32Array, symbol: number): void => { frequencies[symbol] = (frequencies[symbol] ?? 0) + 1; };
  increment(literalLengthFrequencies, END_OF_BLOCK);
  for (let token = 0; token < tokens.count; token += 1) {
    const value = tokens.values[token] ?? 0;
    const distance = tokens.distances[token] ?? 0;
    if (distance === 0) {
      increment(literalLengthFrequencies, value);
    } else {
      increment(literalLengthFrequencies, FIRST_LENGTH_SYMBOL + findBaseIndex(LENGTH_BASE, value));
      increment(distanceFrequencies, findBaseIndex(DISTANCE_BASE, distance));
    }
  }
  // Decoders expect at least one distance code even when the block has no match.
  if (distanceFrequencies.every((frequency) => frequency === 0)) increment(distanceFrequencies, 0);
  return {
    literalLength: buildHuffmanCode(literalLengthFrequencies, MAX_CODE_BITS),
    distance: buildHuffmanCode(distanceFrequencies, MAX_CODE_BITS),
  };
}

interface LengthRun {
  readonly symbol: number;
  readonly extraValue: number;
  readonly extraBits: number;
}

function runLengthEncode(lengths: Uint8Array): LengthRun[] {
  const runs: LengthRun[] = [];
  let position = 0;
  while (position < lengths.length) {
    const value = lengths[position] ?? 0;
    let remaining = 1;
    while (position + remaining < lengths.length && lengths[position + remaining] === value) remaining += 1;
    position += remaining;
    if (value !== 0) {
      // Symbol 16 repeats the previous length, so the first one must be spelled out.
      runs.push({ symbol: value, extraValue: 0, extraBits: 0 });
      remaining -= 1;
    }
    for (const { symbol, minimum, maximum, extraBits } of value === 0 ? ZERO_RUNS : REPEAT_RUNS) {
      while (remaining >= minimum) {
        const size = Math.min(remaining, maximum);
        runs.push({ symbol, extraValue: size - minimum, extraBits });
        remaining -= size;
      }
    }
    for (; remaining > 0; remaining -= 1) runs.push({ symbol: value, extraValue: 0, extraBits: 0 });
  }
  return runs;
}

/** Symbols to transmit: everything up to the last one in use, but no less than the format's `minimum`. */
function usedSymbolCount(lengths: ArrayLike<number>, minimum: number): number {
  let count = lengths.length;
  while (count > minimum && lengths[count - 1] === 0) count -= 1;
  return count;
}

function writeBlockHeader(writer: BitWriter, codes: BlockCodes): void {
  const literalLengthCount = usedSymbolCount(codes.literalLength.lengths, FIRST_LENGTH_SYMBOL);
  const distanceCount = usedSymbolCount(codes.distance.lengths, 1);
  const lengths = new Uint8Array(literalLengthCount + distanceCount);
  lengths.set(codes.literalLength.lengths.subarray(0, literalLengthCount));
  lengths.set(codes.distance.lengths.subarray(0, distanceCount), literalLengthCount);
  const runs = runLengthEncode(lengths);

  const frequencies = new Uint32Array(CODE_LENGTH_SYMBOLS);
  for (const { symbol } of runs) frequencies[symbol] = (frequencies[symbol] ?? 0) + 1;
  const codeLengthCode = buildHuffmanCode(frequencies, MAX_CODE_LENGTH_BITS);
  const orderedLengths = CODE_LENGTH_ORDER.map((symbol) => codeLengthCode.lengths[symbol] ?? 0);
  const codeLengthCount = usedSymbolCount(orderedLengths, 4);

  writer.writeBits(1, 1); // BFINAL
  writer.writeBits(2, 2); // BTYPE = dynamic Huffman
  writer.writeBits(literalLengthCount - FIRST_LENGTH_SYMBOL, 5);
  writer.writeBits(distanceCount - 1, 5);
  writer.writeBits(codeLengthCount - 4, 4);
  for (const length of orderedLengths.slice(0, codeLengthCount)) writer.writeBits(length, 3);
  for (const { symbol, extraValue, extraBits } of runs) {
    writer.writeSymbol(codeLengthCode, symbol);
    writer.writeBits(extraValue, extraBits);
  }
}

function writeTokens(writer: BitWriter, tokens: TokenStream, codes: BlockCodes): void {
  for (let token = 0; token < tokens.count; token += 1) {
    const value = tokens.values[token] ?? 0;
    const distance = tokens.distances[token] ?? 0;
    if (distance === 0) {
      writer.writeSymbol(codes.literalLength, value);
      continue;
    }
    const lengthIndex = findBaseIndex(LENGTH_BASE, value);
    writer.writeSymbol(codes.literalLength, FIRST_LENGTH_SYMBOL + lengthIndex);
    writer.writeBits(value - (LENGTH_BASE[lengthIndex] ?? 0), LENGTH_EXTRA[lengthIndex] ?? 0);
    const distanceIndex = findBaseIndex(DISTANCE_BASE, distance);
    writer.writeSymbol(codes.distance, distanceIndex);
    writer.writeBits(distance - (DISTANCE_BASE[distanceIndex] ?? 0), DISTANCE_EXTRA[distanceIndex] ?? 0);
  }
  writer.writeSymbol(codes.literalLength, END_OF_BLOCK);
}

function adler32(bytes: Uint8Array): number {
  let low = 1;
  let high = 0;
  for (const byte of bytes) {
    low = (low + byte) % 65521;
    high = (high + low) % 65521;
  }
  return ((high << 16) | low) >>> 0;
}

/** Compresses `raw` into a complete zlib stream (header, one deflate block, Adler-32). */
export function zlibCompress(raw: Uint8Array): Uint8Array {
  const tokens = tokenize(raw);
  const codes = buildBlockCodes(tokens);
  const writer = new BitWriter();
  writer.writeBits(0x78, 8);
  writer.writeBits(0x01, 8);
  writeBlockHeader(writer, codes);
  writeTokens(writer, tokens, codes);
  const body = writer.finish();
  const stream = new Uint8Array(body.length + 4);
  stream.set(body);
  new DataView(stream.buffer).setUint32(body.length, adler32(raw));
  return stream;
}
