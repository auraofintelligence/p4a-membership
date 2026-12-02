const desks = { research: 'Source research', draft: 'Draft', 'follow-up': 'Follow-up' };
const reaches = { local: 'Local', national: 'National' };
const statuses = { open: 'Open', done: 'Done' };

// The Redlands directories supplied public source links only. Working records start empty.
const sources = [
  ['redlands', 'local', 'Redlands Civic Lab', 'Local projects and source material', 'https://auraofintelligence.github.io/redlands-mayoral-campaign/'],
  ['islands', 'local', 'Bay Islands Community Services', 'Community network', 'https://bics.org.au/'],
  ['redland-community', 'local', 'Redland Community Centre', 'Community network', 'https://redlandcommunitycentre.org/'],
  ['inquiries', 'national', 'Australian Parliament committees', 'Federal inquiries and submissions', 'https://www.aph.gov.au/Parliamentary_Business/Committees'],
  ['consult', 'national', 'Have your say', 'Federal environment and energy consultations', 'https://consult.dcceew.gov.au/'],
  ['census', 'national', 'Find Census data', 'Evidence about places across Australia', 'https://www.abs.gov.au/census/find-census-data'],
  ['electorates', 'national', 'Federal electorate profiles', 'Electorate maps and descriptions', 'https://www.aec.gov.au/profiles/'],
  ['democracy-sausage', 'national', 'Democracy Sausage', 'Australian politics podcast · ANU', 'https://ausi.anu.edu.au/democracy-sausage-mark-kenny'],
  ['grattan', 'national', 'Politics with Michelle Grattan', 'National political interviews', 'https://podcasts.apple.com/au/podcast/politics-with-michelle-grattan/id703425900'],
];

let directory = [];

export async function mountDirectory(root, filter, writable, { e, actionButton }) {
  const host = root.querySelector('[data-source-directory]');
  if (!host) return;
  try {
    if (!directory.length) {
      const response = await fetch('/centre001-directory.json');
      if (!response.ok) throw new Error();
      const rows = await response.json();
      if (!Array.isArray(rows)) throw new Error();
      directory = rows;
    }
  } catch {
    host.textContent='The Redlands directory could not load. The source links above are available.';
    return;
  }
  const pool = directory.filter(row => !Object.hasOwn(reaches,filter) || row[1] === filter);
  const groups = [...new Set(pool.map(row=>row[3]))].sort();
  host.innerHTML = '<h2>Redlands source directories</h2><div class="form-grid"><label class="field">Search sources<input type="search" placeholder="Name or place"></label><label class="field">Directory<select><option value="">All directories</option>'+
    groups.map(group=>'<option>'+e(group)+'</option>').join('')+'</select></label></div><p aria-live="polite"></p><div class="projects-grid"></div><button type="button" class="button secondary" hidden>Show more sources</button>';
  const search=host.querySelector('input'), select=host.querySelector('select'), more=host.querySelector('button');
  let limit=8;
  function list(){
    const term=search.value.trim().toLocaleLowerCase();
    const matches=pool.filter(([, ,name,category, ,area])=>(!select.value || category===select.value) && (name+' '+area).toLocaleLowerCase().includes(term));
    host.querySelector('p').textContent=matches.length+' matching sources';
    host.querySelector('.projects-grid').innerHTML=matches.slice(0,limit).map(([id,level,name,category,url,area])=>
      `<article class="panel"><span class="eyebrow">${e(category)} · ${reaches[level]}</span><h3><a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(name)} ↗</a></h3><p>${e(area)}</p>${writable?actionButton('Start a research note','001-source',id,'secondary small'):''}</article>`).join('');
    more.hidden=matches.length<=limit;
  }
  search.oninput=select.onchange=()=>{limit=8;list();};
  more.onclick=()=>{limit+=16;list();};
  list();
}

export function centre001View(state, filter, { e, heading, actionButton, sourceLink, dateText }) {
  const desk = state.centre001;
  const reach = Object.hasOwn(reaches, filter) ? filter : 'all';
  const visible = row => reach === 'all' || row.reach === reach;
  const items = desk.items.filter(visible).sort((a,b) =>
    Number(a.status === 'done') - Number(b.status === 'done') ||
    (a.due || '9999').localeCompare(b.due || '9999') || b.updatedAt.localeCompare(a.updatedAt));
  const tabs = Object.entries({ all: 'All work', ...reaches }).map(([key, label]) =>
    `<a class="button ${key === reach ? '' : 'secondary'}" href="#centre001/${key}" ${key === reach ? 'aria-current="page"' : ''}>${label}</a>`).join('');
  function card(item) {
    const own = item.assigneeId === state.actor.id;
    const claim = desk.write && item.status === 'open' && (own || !item.assigneeId)
      ? actionButton(own ? 'Release my item' : 'Take this on', '001-claim', item.id, 'quiet small') : '';
    return `<article class="panel"><div class="section-heading"><span class="chip">${e(reaches[item.reach])} · ${e(desks[item.kind])}</span><span>${e(statuses[item.status])}</span></div>
      <h3>${e(item.title)}</h3>${item.place ? '<p>'+e(item.place)+'</p>' : ''}${item.body ? '<p class="centre001-note">'+e(item.body)+'</p>' : ''}
      ${sourceLink(item.source)}
      <div class="meta-row"><span>Responsibility</span><strong>${e(item.assigneeName || 'Available to take on')}</strong></div>
      ${item.due ? '<div class="meta-row"><span>Follow up</span><strong>'+dateText(item.due)+'</strong></div>' : ''}
      <p class="muted">Updated by ${e(item.updatedBy)} · ${dateText(item.updatedAt)}</p>
      <div class="button-row">${desk.write ? actionButton('Edit item','001-edit',item.id,'secondary small') : ''}${claim}</div></article>`;
  }
  const library = sources.filter(([,level]) => visible({ reach:level })).map(([id,level,name,purpose,url]) =>
    `<article class="panel"><span class="eyebrow">${reaches[level]}</span><h3><a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(name)} ↗</a></h3><p>${e(purpose)}</p>
      ${desk.write ? actionButton('Start a research note','001-source',id,'secondary small') : ''}</article>`).join('');
  return heading('P4A · Local command centre', 'Command Centre 001', 'Keep research, drafts and follow-ups together for your circle.',
    desk.write ? actionButton('Add a work item','001-new',reach,'') : '') +
    `<nav class="button-row" aria-label="Work by reach">${tabs}</nav>
     <section class="subheading"><h2>Workboard</h2>${items.length ? '<div class="projects-grid">'+items.map(card).join('')+'</div>' : '<div class="panel"><p>No '+(reach === 'all' ? '' : reaches[reach].toLowerCase()+' ')+'work saved yet.</p></div>'}</section>
     <section class="subheading"><h2>Source library</h2><div class="projects-grid">${library}</div></section>
     <section class="subheading" data-source-directory><p role="status">Loading the Redlands directories…</p></section>`;
}

export function edit001(state, action, id, filter, { e, field, showDialog }) {
  if (!state.centre001?.write) throw new Error('Editing requires access to 001.');
  const row = action === '001-edit' ? state.centre001.items.find(item => item.id === id) : null;
  if (action === '001-edit' && !row) throw new Error('Reopen the workboard to find this item.');
  const source = action === '001-source' ? [...sources,...directory].find(([key]) => key === id) : null;
  const select = (label,name,options,value) => '<label class="field">'+label+'<select name="'+name+'">'+
    Object.entries(options).map(([key, text]) => '<option value="'+key+'" '+(key===value?'selected':'')+'>'+text+'</option>').join('')+'</select></label>';
  const reach = row?.reach || source?.[1] || (filter === 'national' ? 'national' : 'local');
  const fields = field('Title','title',row?.title || source?.[2] || '',{full:true,required:true,length:140}) +
    select('Reach','reach',reaches,reach) + select('Desk','kind',desks,row?.kind || 'research') +
    field('Place or electorate (optional)','place',row?.place || '',{full:true,length:140}) +
    '<label class="field full">Working notes or draft<textarea rows="6" name="body" maxlength="4000">'+e(row?.body || '')+'</textarea></label>' +
    field('Source link (optional)','source',row?.source || source?.[4] || '',{type:'url',full:true,length:1200}) +
    field('Follow-up date (optional)','due',row?.due || '',{type:'date'}) + select('Status','status',statuses,row?.status || 'open') +
    (row ? '<input type="hidden" name="version" value="'+e(row.version)+'">' : '');
  showDialog(row ? 'Edit work item' : 'Add a work item','Saved items are shared with people who have access to 001.',fields,'centre001','Save item',row?.id || '');
}
