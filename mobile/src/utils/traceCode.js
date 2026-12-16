export function parseTraceCode(input) {
  const value = String(input || '').trim();
  const decode = encoded => { try { return decodeURIComponent(encoded); } catch { return encoded; } };
  const batch = value.match(/\/trace\/batch\/([^/?#]+)/i);
  if (batch) return { traceType: 'batch', qrCode: decode(batch[1]) };
  const journal = value.match(/\/trace\/([^/?#]+)/i);
  if (journal) return { traceType: 'journal', qrCode: decode(journal[1]) };
  return { traceType: /^TXN-/i.test(value) ? 'batch' : 'journal', qrCode: value };
}
