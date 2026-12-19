// Original offline model of one public REST list observation; no network calls.
function provenance(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  if (typeof input.sourceUrl !== 'string' || typeof input.observedAt !== 'string') return null;
  try {
    const url = new URL(input.sourceUrl);
    if (url.origin !== 'https://api.github.com' || url.username || url.password || url.hash) return null;
    const match = /^\/repos\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/(issues|pulls)$/.exec(url.pathname);
    if (!match || ['.', '..'].includes(match[1]) || ['.', '..'].includes(match[2])) return null;
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(input.observedAt)) return null;
    if (new Date(input.observedAt).toISOString().replace('.000Z', 'Z') !==
        input.observedAt.replace('.000Z', 'Z')) return null;
    return match[3];
  } catch { return null; }
}

export function analyzeEvidence(input) {
  const endpoint = provenance(input);
  const unknown = (reason) => ({
    state: 'unknown', pageCount: null, totalCount: null,
    completeness: 'unknown', items: null, reason, endpoint,
  });
  if (!endpoint) return unknown('invalid-provenance');
  if (input.transportError !== undefined && input.transportError !== null && input.transportError !== '') {
    return unknown('transport-error');
  }
  if (input.httpStatus !== 200) return unknown('http-error');
  if (!Array.isArray(input.body)) return unknown('invalid-body');
  const items = [];
  for (const item of input.body) {
    if (!item || typeof item !== 'object' || Array.isArray(item) ||
        !Number.isSafeInteger(item.number) || item.number <= 0) return unknown('invalid-item');
    items.push(item.number);
  }
  if (new Set(items).size !== items.length) return unknown('duplicate-number');
  const page = input.pagination?.page;
  const next = input.pagination?.next;
  const requestPages = new URL(input.sourceUrl).searchParams.getAll('page');
  const pageMatchesRequest = requestPages.length === 0 ||
    (requestPages.length === 1 && requestPages[0] === String(page));
  const validPage = Number.isSafeInteger(page) && page > 0 && pageMatchesRequest;
  const validNext = typeof next === 'boolean';
  const complete = validPage && validNext && page === 1 && next === false;
  const completeness = complete ? 'complete' :
    validPage && validNext ? 'partial' : 'unknown';
  return {
    state: 'known', pageCount: items.length, totalCount: complete ? items.length : null,
    completeness, items, reason: 'observed-page', endpoint,
  };
}
