const instruments = ['Oud', 'Qanun', 'Nay', 'Darbuka', 'Riqq'];
const statuses = ['Pending', 'In progress', 'Resolved'];
const fields = ['instrument', 'date', 'note', 'action', 'status'];

export class Invalid extends Error {}

export function checkId(id) {
  if (!/^[a-f0-9]{24}$/i.test(id)) throw new Invalid('Expected a 24-digit hexadecimal id.');
  return id;
}

function checkDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function validate(input, mode) {
  const filter = mode === 'filter';
  const allowed = filter ? ['instrument', 'status'] : fields;
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Invalid('Expected a JSON object.');
  const result = {};
  for (const [name, value] of Object.entries(input)) {
    if (!allowed.includes(name)) throw new Invalid('Unsupported field or parameter.');
    if (typeof value !== 'string') throw new Invalid(name + ' must be a string.');
    result[name] = value.trim();
  }
  if (mode === 'create') {
    for (const name of ['instrument', 'date', 'note']) {
      if (!(name in result)) throw new Invalid(name + ' is required.');
    }
    result.status ??= 'Pending';
    result.action ??= '';
  }
  if (mode === 'patch' && !Object.keys(result).length)
    throw new Invalid('Supply at least one field.');
  if ('instrument' in result && !instruments.includes(result.instrument))
    throw new Invalid('Invalid instrument.');
  if ('status' in result && !statuses.includes(result.status))
    throw new Invalid('Invalid status.');
  if ('date' in result && !checkDate(result.date))
    throw new Invalid('Use a valid YYYY-MM-DD date.');
  if ('note' in result && (!result.note || result.note.length > 500))
    throw new Invalid('Note must contain 1 to 500 characters.');
  if (result.action?.length > 300) throw new Invalid('Action exceeds 300 characters.');
  return result;
}
