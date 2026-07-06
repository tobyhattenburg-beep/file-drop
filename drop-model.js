// Pure signaling-code + chunking logic for File Drop. Browser (window.DropModel) and Node (module.exports).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DropModel = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Compact an SDP session into a copy-paste code: base64(JSON) with a prefix tag.
  function encodeSignal(kind, sdp) {
    if (kind !== 'offer' && kind !== 'answer') return null;
    if (!sdp || typeof sdp !== 'string') return null;
    var payload = JSON.stringify({ k: kind, s: sdp });
    var b64;
    if (typeof btoa === 'function') b64 = btoa(unescape(encodeURIComponent(payload)));
    else b64 = Buffer.from(payload, 'utf8').toString('base64');
    return 'FD1.' + b64;
  }

  function decodeSignal(code) {
    var m = /^FD1\.([A-Za-z0-9+/=]+)$/.exec(String(code || '').trim());
    if (!m) return null;
    try {
      var json;
      if (typeof atob === 'function') json = decodeURIComponent(escape(atob(m[1])));
      else json = Buffer.from(m[1], 'base64').toString('utf8');
      var o = JSON.parse(json);
      if ((o.k !== 'offer' && o.k !== 'answer') || typeof o.s !== 'string' || !o.s) return null;
      return { kind: o.k, sdp: o.s };
    } catch (e) { return null; }
  }

  // File transfer plan: chunk count for a given size (16KB chunks — safe for datachannels).
  var CHUNK = 16384;
  function chunkPlan(byteLength) {
    var n = Math.max(0, Math.ceil((byteLength || 0) / CHUNK));
    return { chunkSize: CHUNK, chunks: n, lastChunkBytes: n ? (byteLength - (n - 1) * CHUNK) : 0 };
  }

  function progressPct(receivedChunks, totalChunks) {
    if (!totalChunks) return 0;
    return Math.min(100, Math.round((receivedChunks / totalChunks) * 100));
  }

  function fmtBytes(b) {
    b = b || 0;
    if (b >= 1048576) return (Math.round(b / 104857.6) / 10) + ' MB';
    if (b >= 1024) return Math.round(b / 1024) + ' KB';
    return b + ' B';
  }

  // Header message exchanged before chunks.
  function fileHeader(name, size, type) {
    return JSON.stringify({ h: 1, name: String(name || 'file').slice(0, 120), size: size || 0, type: String(type || '') });
  }
  function parseHeader(msg) {
    try {
      var o = JSON.parse(msg);
      if (o.h !== 1 || typeof o.name !== 'string' || typeof o.size !== 'number') return null;
      return { name: o.name, size: o.size, type: o.type || '' };
    } catch (e) { return null; }
  }

  return { encodeSignal: encodeSignal, decodeSignal: decodeSignal, chunkPlan: chunkPlan, progressPct: progressPct, fmtBytes: fmtBytes, fileHeader: fileHeader, parseHeader: parseHeader, CHUNK: CHUNK };
}));
