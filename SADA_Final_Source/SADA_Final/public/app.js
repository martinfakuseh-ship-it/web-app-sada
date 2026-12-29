const byId = id => document.getElementById(id);
const instruments = ['Oud','Qanun','Nay','Darbuka','Riqq'];
const statuses = ['Pending','In progress','Resolved'];
const fields = ['instrument','date','note','action','status'];
const form = byId('editor');
const base = '/api/observations';
let user = null;
let editing = null;
let records = [];
let pending = false;
let loadNumber = 0;

for (const id of ['filter','instrument','state','status']) {
  const choices = ['filter','instrument'].includes(id) ? instruments : statuses;
  choices.forEach(value => byId(id).add(new Option(value,value)));
}

async function api(path, method = 'GET', input) {
  const headers = {};
  if (input) headers['Content-Type'] = 'application/json';
  if (user) headers['X-Sada-User'] = user;
  const response = await fetch(path, {
    method, headers, body: JSON.stringify(input), signal: AbortSignal.timeout(12000)
  });
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    const error = new Error('HTTP ' + response.status + ' · ' + data.error.message);
    error.status = response.status;
    throw error;
  }
  return data;
}

function notice(text, style = '') {
  byId('notice').className = style;
  byId('notice').textContent = text;
}

function signInScreen(message = '', keepDraft = false) {
  loadNumber++;
  byId('workspace').hidden = byId('account').hidden = byId('boot').hidden = true;
  byId('gate').hidden = false;
  byId('authError').textContent = message;
  byId('password').value = '';
  byId('discard').hidden = !keepDraft;
  byId('username').disabled = keepDraft;
  records = [];
  byId('list').replaceChildren();
  if (keepDraft) byId('username').value = user;
  else {
    user = null;
    clearEditor();
    byId('filter').value = byId('state').value = '';
  }
  byId('password').focus();
}

function sessionLost(err) {
  if (![401,403].includes(err.status)) return false;
  signInScreen(err.message + ' Your form is kept in this tab. Sign back in to continue.', true);
  return true;
}

function enter(name) {
  user = name;
  byId('who').textContent = name;
  byId('boot').hidden = byId('gate').hidden = true;
  byId('workspace').hidden = byId('account').hidden = false;
  byId('password').value = '';
  byId('new').focus();
  load();
}

byId('login').onsubmit = async event => {
  event.preventDefault();
  const button = event.submitter || byId('login').querySelector('button');
  button.disabled = byId('discard').disabled = true;
  byId('authError').textContent = '';
  try {
    const data = await api('/api/session','POST',{
      username: byId('username').value, password: byId('password').value
    });
    enter(data.user);
  } catch (err) {
    byId('authError').textContent = err.message;
  } finally {
    button.disabled = byId('discard').disabled = false;
  }
};
byId('discard').onclick = () => signInScreen();
byId('logout').onclick = async () => {
  loadNumber++;
  lock(true);
  try {
    await api('/api/session','DELETE');
    signInScreen();
  } catch (err) {
    notice('Sign out failed. Retry when connected. ' + err.message,'problem');
  } finally { lock(false); }
};

function showText(element, text) {
  element.textContent = text;
  element.dir = 'auto';
  if (/[\u0600-\u06ff]/.test(text)) element.lang = 'ar';
}

function render() {
  const list = byId('list');
  list.replaceChildren();
  byId('count').textContent = records.length + ' shown';
  if (!records.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = byId('filter').value || byId('state').value
      ? 'No matches. Try another instrument or status.'
      : 'No observations yet. Add your first sound check.';
    list.append(empty);
  }
  for (const record of records) {
    const card = byId('record').content.firstElementChild.cloneNode(true);
    const find = selector => card.querySelector(selector);
    find('h3').textContent = record.instrument;
    find('time').dateTime = record.date;
    find('time').textContent = new Date(record.date+'T12:00').toLocaleDateString('en-GB',{dateStyle:'medium'});
    find('.badge').textContent = record.status;
    find('.badge').classList.add('s'+statuses.indexOf(record.status));
    showText(find('.sound'),record.note);
    if (record.action) showText(find('.next p'),record.action);
    else find('.next').remove();
    for (const button of card.querySelectorAll('button'))
      button.setAttribute('aria-label',button.textContent+' '+record.instrument+' observation '+record.date);
    find('.edit').onclick = () => openForm(record);
    find('.remove').onclick = () => {
      if (confirm('Delete this '+record.instrument+' observation?')) save('DELETE',record._id);
    };
    list.append(card);
  }
}

async function load() {
  const current = ++loadNumber;
  const params = new URLSearchParams();
  if (byId('filter').value) params.set('instrument',byId('filter').value);
  if (byId('state').value) params.set('status',byId('state').value);
  byId('retry').hidden = true;
  byId('list').replaceChildren();
  byId('count').textContent = '';
  notice('Loading observations…','busy');
  try {
    const data = await api(base + (params.size ? '?' + params : ''));
    if (current !== loadNumber) return;
    records = data.items;
    render();
    notice('');
  } catch (err) {
    if (current !== loadNumber || sessionLost(err)) return;
    notice('Could not load observations. ' + err.message,'problem');
    byId('retry').hidden = false;
  }
}

function clearEditor() {
  editing = null;
  form.reset();
  byId('issue').textContent = '';
  byId('note').setCustomValidity('');
  byId('date').value = new Date().toLocaleDateString('sv-SE');
  byId('formTitle').textContent = 'Add observation';
  byId('save').textContent = 'Save observation';
  byId('cancel').textContent = 'Clear';
}
function openForm(record) {
  clearEditor();
  if (record) {
    editing = record._id;
    fields.forEach(name => byId(name).value = record[name]);
    byId('formTitle').textContent = 'Edit observation';
    byId('save').textContent = 'Save changes';
    byId('cancel').textContent = 'Cancel';
  }
  form.scrollIntoView();
  byId('instrument').focus({preventScroll:true});
}

function lock(value) {
  pending = value;
  document.querySelectorAll('#workspace button, #workspace input, #workspace select, #workspace textarea, #logout')
    .forEach(control => control.disabled = value);
}

async function save(method, id, body) {
  if (pending) return;
  ++loadNumber;
  lock(true);
  byId('issue').textContent = '';
  notice(method === 'DELETE' ? 'Deleting…' : 'Saving…','busy');
  try {
    const result = await api(id ? base+'/'+id : base, method, body);
    if (method !== 'DELETE' || editing === id) clearEditor();
    byId('filter').value = byId('state').value = '';
    // Refresh the whole list even when the previous view was filtered.
    await load();
    if (byId('workspace').hidden) return;
    const message = method === 'DELETE' ? 'Observation deleted.' :
      result.item.instrument + (id ? ' observation updated.' : ' observation saved.');
    if (byId('retry').hidden) notice(message);
    else notice(message + ' List refresh failed. Retry loading.','problem');
    byId('observations').scrollIntoView();
    byId('listTitle').focus({preventScroll:true});
  } catch (err) {
    if (sessionLost(err)) return;
    const message = 'Change not confirmed. ' + err.message;
    notice(message,'problem');
    if (method !== 'DELETE') byId('issue').textContent = 'Draft kept. Check the list before retrying.';
    byId('retry').hidden = false;
  } finally { lock(false); }
}

form.onsubmit = event => {
  event.preventDefault();
  const input = {};
  fields.forEach(name => input[name] = byId(name).value.trim());
  if (!input.note) {
    byId('note').setCustomValidity('Enter a sound observation.');
    form.reportValidity();
    return;
  }
  save(editing ? 'PATCH' : 'POST', editing, input);
};
byId('new').onclick = () => {
  if (editing) openForm();
  else {
    form.scrollIntoView();
    byId('instrument').focus({preventScroll:true});
  }
};
byId('cancel').onclick = () => openForm();
byId('note').oninput = () => byId('note').setCustomValidity('');
byId('filter').onchange = byId('state').onchange = byId('retry').onclick = load;
clearEditor();
api('/api/session').then(data => data.user ? enter(data.user) : signInScreen())
  .catch(err => signInScreen('Could not check session. ' + err.message));
