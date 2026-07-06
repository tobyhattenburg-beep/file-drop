// Run with: node test-drop.js
const M = require('./drop-model.js');

let passed = 0, failed = 0;
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) passed++;
  else { failed++; console.error(`FAIL ${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`); }
}

const code = M.encodeSignal('offer', 'v=0\r\no=- 123 sdp stuff ü');
check('encode prefix', code.slice(0, 4), 'FD1.');
const dec = M.decodeSignal(code);
check('roundtrip kind', dec.kind, 'offer');
check('roundtrip sdp with unicode', dec.sdp, 'v=0\r\no=- 123 sdp stuff ü');
check('roundtrip answer', M.decodeSignal(M.encodeSignal('answer', 'x')).kind, 'answer');
check('encode bad kind', M.encodeSignal('nope', 'x'), null);
check('encode empty sdp', M.encodeSignal('offer', ''), null);
check('decode junk', M.decodeSignal('hello'), null);
check('decode wrong prefix', M.decodeSignal('FD2.aaaa'), null);
check('decode corrupt b64 json', M.decodeSignal('FD1.aGVsbG8='), null);
check('decode whitespace tolerated', M.decodeSignal('  ' + code + '  ').kind, 'offer');

check('chunk exact', M.chunkPlan(32768), { chunkSize: 16384, chunks: 2, lastChunkBytes: 16384 });
check('chunk remainder', M.chunkPlan(20000), { chunkSize: 16384, chunks: 2, lastChunkBytes: 3616 });
check('chunk zero', M.chunkPlan(0), { chunkSize: 16384, chunks: 0, lastChunkBytes: 0 });
check('chunk tiny', M.chunkPlan(5), { chunkSize: 16384, chunks: 1, lastChunkBytes: 5 });

check('progress', M.progressPct(1, 4), 25);
check('progress done', M.progressPct(4, 4), 100);
check('progress overflow capped', M.progressPct(9, 4), 100);
check('progress zero total', M.progressPct(0, 0), 0);

check('fmtBytes b', M.fmtBytes(512), '512 B');
check('fmtBytes kb', M.fmtBytes(2048), '2 KB');
check('fmtBytes mb', M.fmtBytes(1572864), '1.5 MB');

const h = M.fileHeader('photo.jpg', 123456, 'image/jpeg');
check('header roundtrip', M.parseHeader(h), { name: 'photo.jpg', size: 123456, type: 'image/jpeg' });
check('header junk', M.parseHeader('{"x":1}'), null);
check('header long name truncated', M.parseHeader(M.fileHeader('x'.repeat(200), 1, '')).name.length, 120);

console.log(`file-drop: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
