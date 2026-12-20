// Minimal schema validator — keeps routes honest without pulling in a dependency.
// schema: { field: 'str' | 'str!' | 'num' | 'num!' | 'int' | 'date' | 'date!' | 'bool' | ['a','b'] | fn }
//   "!" = required. Unknown fields are dropped. Returns the cleaned object or throws HttpError(400).

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function clean(body, schema, { partial = false } = {}) {
  const out = {};
  for (const [key, spec] of Object.entries(schema)) {
    const required = typeof spec === 'string' && spec.endsWith('!');
    const type = typeof spec === 'string' ? spec.replace('!', '') : spec;
    let v = body?.[key];
    const missing = v === undefined || v === null || v === '';
    if (missing) {
      if (required && !partial) throw new HttpError(400, `${key} is required`);
      if (v === null || v === '') {
        if (!partial || v !== undefined) out[key] = type === 'bool' ? 0 : null;
      }
      continue;
    }
    if (Array.isArray(type)) {
      if (!type.includes(v)) throw new HttpError(400, `${key} must be one of: ${type.join(', ')}`);
    } else if (type === 'str') {
      v = String(v).trim();
      if (v.length > 5000) throw new HttpError(400, `${key} is too long`);
    } else if (type === 'num' || type === 'int') {
      v = Number(v);
      if (!Number.isFinite(v)) throw new HttpError(400, `${key} must be a number`);
      if (type === 'int') v = Math.trunc(v);
    } else if (type === 'date') {
      v = String(v);
      if (!DATE_RE.test(v)) throw new HttpError(400, `${key} must be a date (YYYY-MM-DD)`);
    } else if (type === 'bool') {
      v = v ? 1 : 0;
    } else if (typeof type === 'function') {
      v = type(v);
    }
    out[key] = v;
  }
  return out;
}

/** Express 4 does not catch rejected promises — wrap async handlers with this. */
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
