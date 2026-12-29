const byId = id => document.getElementById(id);
const instruments = ['Oud','Qanun','Nay','Darbuka','Riqq'];
const statuses = ['Pending','In progress','Resolved'];
const key = 'sada.observations.v2';
const form = byId('editor');
const fields = ['instrument','date','note','action','status'];
let editing = null;
let records = [
  {instrument:'Oud',date:'2026-12-20',note:'أسمع طنينًا خفيفًا عند عزف الأوتار الغليظة.',action:'أغيّر موضع الميكروفون ثم أجرّب العزف مرة أخرى.',status:'Pending'},
  {instrument:'Qanun',date:'2026-12-19',note:'The high strings sound louder than the bass strings in my monitor.',action:'Move the mic toward the bass side and replay the same phrase.',status:'In progress'},
  {instrument:'Nay',date:'2026-12-18',note:'I heard too much breath noise during the quiet intro.',action:'I angled the mic away from the air stream. The second take sounded clear.',status:'Resolved'}
];

function warn() {
  byId('storage').textContent = 'Browser storage unavailable. Changes will last only until you reload.';
}
try {
  const saved = localStorage.getItem(key);
  if (saved) records = JSON.parse(saved);
} catch { warn(); }

for (const id of ['filter','instrument','state','status']) {
  const choices = ['filter','instrument'].includes(id) ? instruments : statuses;
  choices.forEach(value => byId(id).add(new Option(value,value)));
}

function showText(element, text) {
  element.textContent = text;
  element.dir = 'auto';
  if (/[\u0600-\u06ff]/.test(text)) element.lang = 'ar';
}

function render(message = '') {
  const list = byId('list');
  list.replaceChildren();
  let count = 0;
  records.forEach((record,index) => {
    if (byId('filter').value && byId('filter').value !== record.instrument) return;
    if (byId('state').value && byId('state').value !== record.status) return;
    count++;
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
    for (const button of card.querySelectorAll('button')) {
      button.setAttribute('aria-label',button.textContent+' '+record.instrument+' observation '+(index+1));
    }
    find('.edit').onclick = () => openForm(index);
    find('.remove').onclick = () => {
      if (!confirm('Delete this '+record.instrument+' observation?')) return;
      records.splice(index,1);
      if (editing === index) resetForm();
      else if (editing !== null && editing > index) editing--;
      persist('Observation deleted.');
      byId('filter').focus();
    };
    list.append(card);
  });
  byId('count').textContent = count+' of '+records.length;
  if (!count) list.textContent = records.length ? 'No matches. Try another instrument or status.' : 'Add your first observation.';
  byId('notice').textContent = message;
}

function persist(message) {
  try { localStorage.setItem(key, JSON.stringify(records)); } catch { warn(); }
  render(message);
}

function resetForm() {
  editing = null;
  form.reset();
  byId('note').setCustomValidity('');
  byId('date').value = new Date().toLocaleDateString('sv-SE');
  byId('formTitle').textContent = 'Add observation';
  byId('save').textContent = 'Save observation';
  byId('cancel').textContent = 'Clear';
}

function openForm(index) {
  resetForm();
  if (index !== null) {
    editing = index;
    fields.forEach(name => byId(name).value = records[index][name]);
    byId('formTitle').textContent = 'Edit observation';
    byId('save').textContent = 'Save changes';
    byId('cancel').textContent = 'Cancel';
  }
  form.scrollIntoView();
  byId('instrument').focus({preventScroll:true});
}

byId('new').onclick = () => openForm(null);
byId('cancel').onclick = () => openForm(null);
byId('filter').onchange = byId('state').onchange = () => render();
byId('note').oninput = () => byId('note').setCustomValidity('');
form.onsubmit = event => {
  event.preventDefault();
  const record = {};
  fields.forEach(name => record[name] = byId(name).value.trim());
  if (!record.note) {
    byId('note').setCustomValidity('Enter a sound observation.');
    form.reportValidity();
    return;
  }
  const wasEditing = editing !== null;
  if (wasEditing) records.splice(editing,1);
  records.unshift(record);
  byId('filter').value = byId('state').value = '';
  resetForm();
  persist(wasEditing ? 'Observation updated.' : 'Observation added.');
  byId('observations').scrollIntoView();
  byId('list').querySelector('.edit').focus({preventScroll:true});
};
resetForm();
render();
