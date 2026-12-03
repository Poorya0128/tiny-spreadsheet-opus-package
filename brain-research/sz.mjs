// Analysis only: raw size and packed-size estimates for plausible Node packers.
import { readFileSync } from 'node:fs';
import zlib from 'node:zlib';
const b = readFileSync(process.argv[2]);
const br = zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: b.length } }).length;
const df = zlib.deflateRawSync(b, { level: 9, memLevel: 9 }).length;
const b64 = (n) => Math.ceil(n / 3) * 4;
// stub sizes measured from minimal working stubs (see stubs.mjs)
const stubBr = "eval(''+require('zlib').brotliDecompressSync(Buffer.from('','base64')))".length;
const stubDf = "eval(''+require('zlib').inflateRawSync(Buffer.from('','base64')))".length;
console.log(`${process.argv[2]} raw ${b.length} | brotli ${br} -> b64 packed ~${b64(br) + stubBr} | deflate ${df} -> b64 packed ~${b64(df) + stubDf}`);
