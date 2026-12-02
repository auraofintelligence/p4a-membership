import {conversationStarter} from './media-baseline.mjs';
import {areaQuestion,issueAreas,placeAreas} from './media-areas.mjs';
import {workspaceSeed} from './workspace-context.mjs';
import {workspaceQueues} from './workspace-queues.mjs';
import {windows,actionIcon,reportView,showsView} from './question-research.mjs';
import {starters,deskStarters} from './starters.mjs';
import {sources} from './sources.mjs';
const $=s=>document.querySelector(s);
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const desks={
  overview:['Command centre',0],questions:['Questions',1],'media-monitor':['Media monitor',6],sources:['Source library',1],media:['Media directories',6],national:['National opportunities',7],
  outreach:['Outreach desk',2],content:['Content drafts',3],conversations:['Conversations',4],review:['Review queue',5],helpers:['Helpers & handovers',8],
};
const replyScopes={clarify:'Confirm what may be shared',reply:'Reply to sender',share:'Sender permits an attributed summary'};
const phases={draft:'Draft',review:'Awaiting review',approved:'Approved',recorded:'Action recorded'};
const kinds={research:'Research note',draft:'Content draft','follow-up':'Outreach'};
const workspaceSprite={2:0,3:1,4:2,5:3,8:4};
const sprite=id=>'<span aria-hidden="true" class="'+(Object.hasOwn(workspaceSprite,id)?
  'workspace-character w'+workspaceSprite[id]:'sprite s'+id)+'"></span>';
const button=(label,action,id='',secondary=true)=>'<button type="button" class="button'+(secondary?' secondary':'')+'" data-action="'+action+'" data-id="'+e(id)+'">'+e(label)+'</button>';
const link=(key,label=desks[key][0])=>'<a class="button secondary" href="#'+key+'">'+e(label)+'</a>';
const itemLink=i=>'<a class="item-link" href="#item/'+encodeURIComponent(i.id)+'">'+e(i.title)+'</a>';
const phase=i=>i.phase||'draft';
const when=value=>new Date(value).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short'});
const input=(name,label,value='',type='text',required=false,max=140)=>'<label class="field"><span>'+label+'</span><input name="'+name+'" type="'+type+'" maxlength="'+max+'" value="'+e(value)+'" '+(required?'required':'')+'></label>';
const area=(name,label,value='',max=4000,required=false)=>'<label class="field full"><span>'+label+'</span><textarea rows="5" name="'+name+'" maxlength="'+max+'" '+(required?'required':'')+'>'+e(value)+'</textarea></label>';
const select=(name,label,options,value)=>'<label class="field"><span>'+label+'</span><select name="'+name+'">'+Object.entries(options).map(([k,v])=>'<option value="'+e(k)+'" '+(k===value?'selected':'')+'>'+e(v)+'</option>').join('')+'</select></label>';
let state,desk,library=[...sources],directoryFailed=false,view='overview',itemId='',toastTimer;
const menu=$('#sidebar'),main=$('#view'),mobile=matchMedia('(max-width:960px)');
function notice(message){$('#toast').textContent=message;$('#toast').className='visible';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').className='',5000);}
async function json(path,options){const r=await fetch(path,{credentials:'same-origin',...options});const d=await r.json();if(!r.ok)throw Object.assign(Error(d.error||'Request failed.'),{status:r.status});return d;}
async function load(){state=await json('/api/bootstrap');desk=state.centre001;if(!desk)throw Error('Your account needs access to Command Centre 001.');}
const pending=new Map();
async function save(type,data){
  const key=JSON.stringify([type,data]);const id=pending.get(key)||crypto.randomUUID();pending.set(key,id);
  try{await json('/api/commands',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'centre001.'+type,id,revision:state.revision,data})});await load();pending.delete(key);return 'work-'+id;}
  catch(err){if(err.status===409)await load();throw err;}
}
function drawer(open,restore=true){
  menu.classList.toggle('open',open);$('#scrim').hidden=!open;$('#workspace').inert=open;
  $('#menu').setAttribute('aria-expanded',String(open));if(open)$('#close-menu').focus();else if(restore&&mobile.matches)$('#menu').focus();
}
$('#menu').onclick=()=>drawer(true);$('#close-menu').onclick=$('#scrim').onclick=()=>drawer(false);
mobile.addEventListener('change',event=>{if(!event.matches)drawer(false,false);});
document.addEventListener('keydown',ev=>{if(!menu.classList.contains('open'))return;if(ev.key==='Escape'){drawer(false);return;}
  if(ev.key==='Tab'){const list=[...menu.querySelectorAll('button,a')];if(ev.shiftKey&&document.activeElement===list[0]){ev.preventDefault();list.at(-1).focus();}else if(!ev.shiftKey&&document.activeElement===list.at(-1)){ev.preventDefault();list[0].focus();}}
});
function nav(){
  const group=(name,keys)=>'<div class="nav-group"><p class="nav-heading">'+name+'</p>'+keys.map(key=>'<a href="#'+key+'" '+(view===key?'aria-current="page"':'')+'>'+(key==='questions'?actionIcon('question'):sprite(desks[key][1]))+desks[key][0]+'</a>').join('')+'</div>';
  $('#desks').innerHTML=group('Explore',['overview','questions','media-monitor','sources','media','national'])+group('Your workspace',['outreach','content','conversations','review','helpers']);
}
function cards(items,empty){
  return items.length?'<div class="project-grid work-cards">'+items.map(i=>'<article class="project-card"><span class="source-category">'+e(kinds[i.kind])+' · '+e(i.reach)+'</span><h3>'+itemLink(i)+'</h3><p>'+e(i.contact||i.place||'')+'</p><span class="phase">'+phases[phase(i)]+'</span><p class="small">'+e(i.assigneeName||'Unassigned')+(i.due?' · Follow up '+e(i.due):'')+'</p></article>').join('')+'</div>':'<div class="empty-state"><p>'+e(empty)+'</p></div>';
}
function journey(){
  const steps=[['sources','Find a source'],['outreach','Prepare outreach'],['review','Human review'],['conversations','Log contact & replies']];
  return '<section class="journey"><h2>Outreach flow</h2><ol>'+steps.map(([key,label])=>'<li><a href="#'+key+'">'+sprite(desks[key][1])+e(label)+'</a></li>').join('')+'</ol></section>';
}
function overview(){
  const tiles=[['media-monitor','Explore people, topics and places through source trails'],['questions','Connect context, teammates and public research'],['outreach','Prepare a contact or follow-up'],['content','Write and revise material'],['conversations','Pick up a reply'],['review','Check work before it goes out'],['helpers','Hand work to a person or AI'],['national','Explore federal sources']];
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Brisbane',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const queue=workspaceQueues(desk.items,state.actor.id,desk,today);
  return '<section class="dashboard-hero"><img src="/room001/point-lookout.jpg" alt="Main Beach from Point Lookout on Minjerribah"><p class="eyebrow">P4A · Local and national</p><h2>Your local<br>command centre.</h2><div class="actions hero-actions">'+link('outreach','Open outreach desk')+link('media','Browse media')+link('sources','Open source library')+'</div></section><p class="photo-credit"><a href="https://commons.wikimedia.org/wiki/File:View_of_Main_Beach_from_Point_Lookout_(North_Stradbroke_Island).JPG">Main Beach, Point Lookout</a> · S. Newrick · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · cropped and overlaid.</p><div class="content">'+journey()+'<section class="command-actions"><div class="panel-head"><h2>Your workspace</h2></div><div class="command-grid">'+tiles.map(([key,copy])=>'<a class="command-action desk-link" href="#'+key+'">'+(key==='questions'?actionIcon('question'):sprite(desks[key][1]))+'<span><strong>'+desks[key][0]+'</strong><small>'+copy+'</small></span><span class="command-arrow" aria-hidden="true">↗</span></a>').join('')+'</div></section>'+
    '<section class="workspace-queue"><div class="panel-head"><div class="workspace-queue-heading"><span aria-hidden="true" class="workspace-character w5"></span><div><h2>Your turn</h2><p>'+queue.review.length+' reviews · '+queue.approved.length+' approved actions · '+queue.due.length+' follow-ups due</p></div></div>'+link('review','Open review queue')+'</div>'+cards(queue.decisions.slice(0,6),'No decision or follow-up needs you right now. Start with a topic or place, then assign the work or prepare a reviewed draft.')+'<div class="actions"><a class="button secondary" href="#media-monitor?tab=areas&period=365">Explore topics and places</a></div></section>'+
    (queue.waitingReview.length?'<section class="workspace-queue"><div class="panel-head"><h2>Waiting for another reviewer · '+queue.waitingReview.length+'</h2></div><p>Another person with 001 review access must decide on these drafts.</p>'+cards(queue.waitingReview.slice(0,4),'')+'</section>':'')+
    '<section class="workspace-queue"><div class="panel-head"><h2>With teammates · '+queue.delegated.length+'</h2>'+link('helpers','Open handovers')+'</div>'+cards(queue.delegated.slice(0,4),'Nothing is assigned to another contributor yet.')+'</section>'+
    '<section class="workspace-queue"><div class="panel-head"><h2>Ready to claim or assign · '+queue.available.length+'</h2></div>'+cards(queue.available.slice(0,4),'No unassigned work.')+'</section></div>';
}
function libraryView(){
  const pool=library.filter(r=>view==='national'?r[1]==='national':view==='media'?r[0].startsWith('directory-'):true);
  const categories=[...new Set(pool.map(r=>r[3]))].sort();
  const filterUrl=new URLSearchParams(location.hash.split('?')[1]||'');
  main.innerHTML='<div class="content">'+title(view)+'<div class="toolbar media-toolbar">'+input('search','Search sources','','search')+select('category','Directory',Object.fromEntries([['','All directories'],...categories.map(k=>[k,k])]),'')+select('reach','Reach',{'':'All places',local:'Local',national:'National'},filterUrl.get('reach')||'')+'</div><p id="count" aria-live="polite"></p><div id="matches" class="project-grid source-grid"></div><button class="button secondary" id="more" hidden>More sources</button>'+(directoryFailed?'<p role="alert">The full Redlands directory could not load. Refresh to try again.</p>':'')+'</div>';
  let limit=12;
  function filter(){
    const term=main.querySelector('.media-toolbar [name=search]').value.trim().toLowerCase();const category=main.querySelector('.media-toolbar [name=category]').value,reach=main.querySelector('.media-toolbar [name=reach]').value;
    const rows=pool.filter(r=>(!category||r[3]===category)&&(!reach||reach===r[1])&&(r[2]+' '+r[3]+' '+(r[5]||'')).toLowerCase().includes(term));
    $('#count').textContent=rows.length+' sources';$('#more').hidden=limit>=rows.length;
    $('#matches').innerHTML=rows.slice(0,limit).map(r=>'<article class="project-card media-card"><span class="source-category">'+e(r[1])+' · '+e(r[3])+'</span><h3>'+e(r[2])+'</h3><p>'+e(r[5]||'')+'</p><div class="actions"><a href="'+e(r[4])+'" target="_blank" rel="noopener noreferrer">Open source ↗</a>'+(r[6]?'<a href="'+e(r[6])+'" target="_blank" rel="noopener noreferrer">Contact route ↗</a>':'')+'</div>'+(desk.write?'<div class="actions">'+button('Prepare outreach','source-outreach',r[0],false)+button('Save research note','source-note',r[0])+'</div>':'')+'</article>').join('');
  }
  main.querySelector('.toolbar').oninput=()=>{limit=12;filter();};$('#more').onclick=()=>{limit+=24;filter();};filter();
}
function title(key){return '<div class="route-heading">'+(key==='questions'?actionIcon('question'):sprite(desks[key][1]))+'<h2>'+desks[key][0]+'</h2></div>';}
function flow(i){return '<div class="flow" aria-label="Workflow">'+Object.entries(phases).map(([k,v])=>'<span '+(phase(i)===k?'aria-current="step" class="phase"':'')+'>'+v+'</span>').join('<span aria-hidden="true">→</span>')+'</div>';}
const solo=()=>desk.owner&&!desk.helpers.length;
function itemView(i){
  if(!i)return '<div class="content">This item is unavailable. '+link('overview')+'</div>';
  const stage=phase(i), own=!i.assigneeId||i.assigneeId===state.actor.id||desk.delegate;
  let controls='';
  if(desk.write&&own)controls+=button('Edit draft','edit',i.id);
  if(desk.write&&own&&stage==='draft')controls+=button('Request review','submit',i.id,false);
  if(desk.review&&stage==='review'){
    if(solo()||![i.authorId,i.submittedBy].includes(state.actor.id)) controls+=button('Review & approve','approve',i.id,false);
    controls+=button('Request changes','return',i.id);
  }
  if(desk.write&&own&&stage==='approved')controls+=button('Copy approved text','copy-approved',i.id)+(i.contactUrl?'<a class="button secondary" href="'+e(i.contactUrl)+'" target="_blank" rel="noopener noreferrer">Open contact route ↗</a>':'')+button(i.kind==='draft'?'Log publication':'Log outbound contact','record',i.id,false);
  if(desk.write)controls+=button('Log incoming reply','reply',i.id);
  const history=(i.history||[]).map(h=>'<li><strong>'+e(h.event)+'</strong> · '+e(h.by)+'<br><small>'+e(when(h.at))+'</small>'+(h.note?'<p class="log-note">'+e(h.note)+'</p>':'')+(h.replyScope?'<p>Permission recorded · '+e(replyScopes[h.replyScope])+'</p>':'')+(h.evidence?'<p><a href="'+e(h.evidence.url)+'" target="_blank" rel="noopener noreferrer">'+e(h.evidence.programme)+'</a> · '+e(h.evidence.type)+' · '+e(h.evidence.day)+(h.evidence.person?' · '+e(h.evidence.person)+' · '+e(h.evidence.role):'')+(h.evidence.roleSource?' · <a href="'+e(h.evidence.roleSource)+'" target="_blank" rel="noopener noreferrer">Role source ↗</a>':'')+'</p>':'')+(h.followUpDue?'<p>Follow up '+e(h.followUpDue)+'</p>':'')+(h.approvedDraft?'<details><summary>Approved copy</summary><p class="item-text">'+e(h.approvedDraft.body)+'</p><p>'+e(h.approvedDraft.contact)+'</p></details>':'')+'</li>').join('');
  const trail='<section class="panel"><h2>Conversation &amp; decision history</h2>'+(history?'<ol class="history">'+history+'</ol>':'<p>New actions are recorded here.</p>')+'</section>';
  if(i.question) return '<div class="content"><article class="panel"><div class="panel-head"><h2>'+e(i.title)+'</h2>'+link('questions')+'</div><p class="item-text">'+e(i.body)+'</p></article>'+questionPanel(i)+trail+'</div>';
  const parent=desk.items.find(row=>row.id===i.questionId);
  return '<div class="content"><article class="panel"><div class="panel-head"><div><p class="eyebrow">'+e(kinds[i.kind])+' · '+e(i.reach)+'</p><h2>'+e(i.title)+'</h2></div>'+link('overview','Dashboard')+'</div>'+flow(i)+(parent?'<p>Linked question · '+itemLink(parent)+'</p>':'')+'<p>'+e(i.contact||i.place||'')+'</p><p class="item-text">'+e(i.body)+'</p>'+(i.source?'<a href="'+e(i.source)+'" target="_blank" rel="noopener noreferrer">Supporting source ↗</a>':'')+'<p class="meta">Responsible: '+e(i.assigneeName||'Unassigned')+(i.due?' · Follow up '+e(i.due):'')+(i.helper?' · AI assistance: '+e(i.helper):'')+'</p><div class="actions">'+controls+'</div></article><section class="panel"><h2>Handover</h2><div class="actions">'+(desk.write&&(!i.assigneeId||i.assigneeId===state.actor.id)&&i.status!=='done'?button(i.assigneeId?'Release my item':'Take this on','claim',i.id):'')+(desk.delegate&&desk.helpers.length?button('Assign a helper','assign',i.id):'')+(desk.write&&own?button('Prepare AI brief','brief',i.id):'')+'</div></section><section class="panel"><h2>Conversation & decision history</h2>'+(history?'<ol class="history">'+history+'</ol>':'<p>Earlier saved item. New actions are recorded here.</p>')+'</section></div>';
}
let mediaReport;
let mediaRequest;
let mediaView;
async function showMediaMonitor(){
  if(!mediaView){
    main.innerHTML='<div class="content"><p role="status">Loading the media monitor…</p></div>';
    try { mediaView=(await import('./media-monitor.mjs')).renderMediaMonitor; }
    catch { if(view==='media-monitor')main.innerHTML='<div class="content"><p role="alert">The media monitor could not load. Reload the page to retry.</p></div>'; return; }
    if(view!=='media-monitor')return;
  }
  const refresh = desk.write ? async () => {
    const button=$('#monitor-refresh');
    button.disabled=true;
    const status=$('#monitor-message');
    status.textContent='Checking ministry archives, headlines and podcast sources…';
    try {
      mediaReport=await json('/api/001/media',{method:'POST'});
      await load();
      if(view==='media-monitor')showMediaMonitor();
    } catch(error) { status.textContent=error.message; }
    finally { button.disabled=false; }
  } : null;
  mediaView(main,{e,report:mediaReport,items:desk.items,write:desk.delegate && desk.write,refresh});
  if(mediaReport!==undefined || mediaRequest)return;
  mediaRequest=json('/api/001/media').then(report=>{
    if(mediaReport===undefined)mediaReport=report;
    if(view==='media-monitor')showMediaMonitor();
  }).catch(error=>{
    if(view==='media-monitor')$('#monitor-message').textContent=error.message;
  }).finally(()=>{mediaRequest=null;});
}

function renderPage(){
  if(!desk)return;
  const hash=location.hash.slice(1).split('?')[0];let [key,id]=hash.split('/');
  if(key==='centre001') key=id==='national'?'national':id==='local'?'sources':'overview';
  view=Object.hasOwn(desks,key)||key==='item'?key:'overview';itemId=id||'';nav();
  $('#screen-title').textContent=desks[view]?.[0]||'Work item';document.title=$('#screen-title').textContent+' · P4A 001';
  $('#identity').textContent=state.actor.name+' · '+(desk.owner?'Workspace owner':desk.review?'Reviewer':desk.write?'Contributor':'Reader');$('#identity').classList.add('connected');$('#quick').hidden=!desk.write;
  if(['national','media','sources'].includes(view))return libraryView();
  if(view==='overview'){
    main.innerHTML=overview();
    const content=main.querySelector('.content');
    content.prepend(content.querySelector('.workspace-queue'));
    return;
  }
  if(view==='media-monitor'){showMediaMonitor();return;}
  if(view==='questions'){
    main.innerHTML='<div class="content">'+title(view)+cards(desk.items.filter(item=>item.question),'Saved questions will appear here.')+'</div>';
    return;
  }
  if(view==='item'){main.innerHTML=itemView(desk.items.find(i=>i.id===itemId));return;}
  const items=[...desk.items].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  const copy={outreach:'Choose a source, prepare the message, then request review.',content:'Keep the copy, intended channel and approval together.',conversations:'Open an item to log a reply or pick up its next follow-up.',review:'Open a submitted draft to read the exact text and record a decision.',helpers:'Choose an item to take it on, assign a contributor or prepare a brief for an AI helper.'};
  const rows=items.filter(i=>view==='outreach'?i.kind==='follow-up':view==='content'?i.kind==='draft':view==='review'?phase(i)==='review':view==='conversations'?i.kind==='follow-up'||i.history?.some(h=>h.event==='Incoming conversation note'):true);
  main.innerHTML='<div class="content">'+title(view)+'<p>'+copy[view]+'</p>'+(view==='helpers'?'<section class="panel"><h3>Who can do what</h3><p>Contributors draft and log replies. An authorised human approves the copy. AI helpers work from a brief you choose to share.</p><p>'+e(desk.delegate?(desk.helpers.length?desk.helpers.map(h=>h.name).join(', ')+' can receive a handover.':'You can work solo now. Assignments become available when another contributor has a 001 account.'): 'Your access is shown beside your name.')+'</p></section>':'')+cards(rows,'No items here yet.')+'</div>';
}

// Keep unfinished entries within this open tab when switching desks or suggestions.
const drafts=new Map();
let builderKey='',builderItem=null,chosenSource=null;
function form(title,copy,fields,confirm,handler){
  const host=$('#inline-fields');
  if(!host)return;
  const key=JSON.stringify([view,builderItem?.id||itemId,builderItem?.version,chosenSource?.[0],builderKey,title,location.hash.split('?')[1]||'']);
  host.innerHTML='<form class="desk-builder"><h3 tabindex="-1">'+e(title)+'</h3><p>'+e(copy)+'</p><div class="form-grid">'+fields+'</div><p data-error role="alert"></p><div class="actions"><button type="submit" class="button">'+e(confirm)+'</button></div></form>';
  const f=host.querySelector('form');
  for(const [name,value] of Object.entries(drafts.get(key)||{})){
    const field=f.elements.namedItem(name);
    if(field?.type==='checkbox')field.checked=value==='yes';
    else if(field)field.value=value;
  }
  f.addEventListener('invalid',ev=>{const details=ev.target.closest('details');if(details)details.open=true;},true);
  f.oninput=()=>drafts.set(key,{...Object.fromEntries(new FormData(f)),...(f.elements.watch?{watch:f.elements.watch.checked?'yes':''}:{})});
  f.onsubmit=async ev=>{
    ev.preventDefault();const submit=f.querySelector('[type=submit]');submit.disabled=true;
    f.querySelector('[data-error]').textContent='';
    try{await handler(Object.fromEntries(new FormData(f)));drafts.delete(key);if(f.isConnected)render();}
    catch(err){f.querySelector('[data-error]').textContent=err.message;}
    finally{submit.disabled=false;}
  };
}
function editor(i,kind,source,starterKey,linkedQuestion=''){
  const suggestion=starters[starterKey]||starters[kind==='draft'?'update':kind==='research'?'verify':'contact'];
  const record=i||{};
  const areaKey=new URLSearchParams(location.hash.split('?')[1]||'').get('area')||(['outreach','content'].includes(view)?'local':'');
  const linked=desk.items.find(item=>item.id===linkedQuestion&&item.question);
  const contextual=!i&&kind!=='research'?workspaceSeed({areaKey,kind,question:linked}):null;
  const effectiveSource=source||(contextual?.sourceUrl?['area-'+(areaKey||linkedQuestion),contextual.reach,contextual.sourceLabel,
    'Public starting source',contextual.sourceUrl]:null);
  const seedTitle=contextual?.title||(effectiveSource?effectiveSource[2]+' · '+suggestion.label:suggestion.title);
  const body=record.body || (record.history?.some(entry=>entry.event==='Incoming conversation note')?
    'Thank you for getting in touch. I’d like to clarify [one question] before agreeing the next step.':contextual?.body||suggestion.body);
  const fields=input('title','Subject',record.title??seedTitle,'text',true)+
    input('contact','Recipient or publishing channel',record.contact??(contextual?'':kind!=='research'?source?.[2]:'')??'','text',false,180)+
    area('body',kind==='research'?'Research notes':'Editable draft',body)+
    questionField(record.questionId??linkedQuestion)+
    (effectiveSource?'<p class="field full">Starting source: <a href="'+e(effectiveSource[4])+'" target="_blank" rel="noopener noreferrer">'+e(effectiveSource[2])+' ↗</a></p>':'')+
    '<details class="field full builder-details"><summary>Source, place &amp; follow-up</summary><div class="form-grid">'+
    select('kind','Desk',kinds,record.kind||kind)+select('reach','Reach',{local:'Local',national:'National'},record.reach||contextual?.reach||effectiveSource?.[1]||(view==='national'?'national':'local'))+
    input('source','Source link',record.source??effectiveSource?.[4]??'','url',false,1200)+input('contactUrl','Public contact route',record.contactUrl??effectiveSource?.[6]??'','url',false,1200)+
    input('place','Place or electorate',record.place||'')+input('due','Follow-up date',record.due||'','date')+
    input('helper','AI helper used',record.helper||'','text',false,100)+select('status','Work item',{open:'Open',done:'Closed'},record.status||'open')+'</div></details>';
  form(i?'Edit draft':suggestion.label,i?'Saving edits returns this item to draft.':contextual?
    'This public source is a starting point. Check the details and choose the actual recipient or channel before requesting review.':'Adapt the suggested wording before sharing it with anyone.',
    fields,i?'Save changes':kind==='research'?'Save research note':'Save draft',async data=>{
    const id=await save('save',i?{...data,itemId:i.id,version:i.version}:data);
    location.hash='item/'+(i?.id||id);notice('Saved.');
  });
}
function startConversation(linkedQuestion=''){
  const areaKey=new URLSearchParams(location.hash.split('?')[1]||'').get('area')||'';
  const linked=desk.items.find(item=>item.id===linkedQuestion&&item.question);
  const contextual=workspaceSeed({areaKey,kind:'incoming',question:linked});
  const fields=input('contact','Who contacted you?','','text',true,180)+input('title','What was it about?',contextual?.title||'','text',true)+
    area('incomingNote','What did they say or ask?','',1500,true)+select('reach','Reach',{local:'Local',national:'National'},contextual?.reach||'local')+input('due','When do you want to follow up?','','date')+
    select('replyScope','Permission recorded from the sender',replyScopes,'clarify')+
    input('contactUrl','Preferred reply page (optional)','','url',false,1200)+
    (contextual?.sourceUrl?input('source','Starting public source',contextual.sourceUrl,'url',false,1200):'')+questionField(linkedQuestion);
  form('Start a conversation','Record the sender’s actual words in your own summary. Check what they permit you to share and add a follow-up date when you owe an answer.',fields,'Save incoming conversation',async data=>{
    const id=await save('save',{...data,kind:'follow-up',body:'',status:'open'});location.hash='item/'+id;notice('Incoming message recorded.');
  });
}
function stepForm(i,action){
  const titles={approve:'Approve this copy',return:'Request changes',record:i.kind==='draft'?'Record publication':'Record outbound contact',reply:'Log incoming reply',assign:'Assign a human helper',submit:'Request human review'};
  const copy={approve:solo()?'You are the solo owner. Confirm you reviewed this exact copy. Your decision is recorded.':'Your approval applies to this exact copy. Edits require a new review.',return:'Describe the change the drafter should make.',record:'Record what you have already sent or published through the external channel.',reply:'Summarise the reply, who it came from and any agreed next step.',assign:'The selected contributor becomes responsible for this item.',submit:'The current draft will appear in the human review queue.'};
  const draft=['submit','approve'].includes(action)?'<section class="panel field full"><strong>'+e(i.title)+'</strong><p>'+e(i.contact||i.place||'')+'</p><p class="item-text">'+e(i.body)+'</p>'+(i.helper?'<p>AI assistance: '+e(i.helper)+'</p>':'')+'</section>':'';
  const fields=action==='assign'?select('targetId','Contributor',Object.fromEntries(desk.helpers.map(h=>[h.id,h.name])),i.assigneeId):draft+
    area('note',action==='record'?'Channel, recipient and outcome':action==='reply'?'Conversation note':'Decision note','',1500,['record','reply','return'].includes(action))+
    (['reply','record'].includes(action)?input('due','Next follow-up (optional)',i.due||'','date'):'');
  form(titles[action],i.title+' · '+copy[action],fields,titles[action],async data=>{
    await save('step',{action,itemId:i.id,version:i.version,...data});notice('Added to the item history.');
  });
  const note=$('#inline-fields [name=note]');
  if(note)note.placeholder=({reply:'Who replied? What did they ask, and who will follow up?',record:'Where and when did you send or publish it? What happened?',return:'Which detail needs changing, and what would resolve it?',approve:'Optional: what evidence or wording did you check?',submit:'Optional: what would you like the reviewer to check?'})[action]||'';
}
function brief(i){
  const fields=input('helper','AI helper name','','text',true,100)+area('brief','Instructions to share','Prepare a draft for human review.\nTask: '+i.title+'\nPublic source: '+(i.source||'[add a source]')+'\nReturn the draft and facts that need checking.',1500,true);
  form('Brief an AI helper','Choose what to share. A copy of the brief and the helper name stays in the item history. Paste the brief into your AI tool yourself.',fields,'Save brief & copy',async data=>{
    await save('step',{action:'brief',itemId:i.id,version:i.version,note:data.brief,helper:data.helper});
    try{await navigator.clipboard.writeText(data.brief);notice('Brief saved and copied. Paste the returned draft into Edit draft.');}
    catch{notice('Brief saved. Copy it from the item history.');}
  });
}

function focusBuilder(){
  $('#inline-builder').hidden=false;
  $('#inline-fields h3')?.focus({preventScroll:true});
  $('#inline-builder')?.scrollIntoView({block:'start'});
}
function selectStarter(key,source,focus=false){
  if(!desk.write||!starters[key])return;
  builderKey=key;chosenSource=source;builderItem=null;
  editor(null,starters[key].kind,source,key);
  if(focus)focusBuilder();
}
function nextAction(i){
  const own=!i.assigneeId||i.assigneeId===state.actor.id||desk.delegate;
  if(phase(i)==='review'&&desk.review){
    return solo()||![i.authorId,i.submittedBy].includes(state.actor.id)?'approve':'return';
  }
  if(!desk.write)return null;
  if(phase(i)==='approved'&&own)return 'record';
  if(phase(i)==='recorded'||!own)return 'reply';
  if(phase(i)==='draft'&&i.body.trim()&&(i.kind==='research'||i.contact))return 'submit';
  return phase(i)==='draft'?'edit':null;
}
function existingBuilder(i,action){
  builderItem=i;builderKey=action;chosenSource=null;
  if(!action){
    $('#inline-fields').innerHTML='<p>Awaiting a decision from an authorised reviewer.</p>';return;
  }
  if(action==='edit')editor(i,i.kind);
  else if(action==='brief')brief(i);
  else stepForm(i,action);
}
function render(){
  if(!desk)return;
  renderPage();
  if(view==='media-monitor')return;
  const content=main.querySelector('.content');if(!content)return;
  const i=desk.items.find(item=>item.id===itemId);
  if(view==='item'&&!i)return;
  if(!desk.write && !(desk.review&&['item','review','overview'].includes(view)))return;
  const host=document.createElement('section');host.id='inline-builder';host.className='panel inline-builder';
  host.innerHTML='<div data-workflow-guide></div><div data-builder-context></div><div data-suggestions class="builder-suggestions"></div><div id="inline-fields"></div>';
  const anchor=view==='overview'?content.querySelector('.workspace-queue'):view==='item'?content.querySelector('article'):content.querySelector('.route-heading');
  if(anchor)anchor.after(host);else content.prepend(host);
  const context=host.querySelector('[data-builder-context]'),suggestions=host.querySelector('[data-suggestions]');
  const guides={
    outreach:['Check a public source','Name the real recipient','Request human review before contact'],
    content:['Check the source and local effect','Draft the exact words','Request human review before publishing'],
    conversations:['Record what was received','Check permission to share','Name a follow-up owner and date'],
    review:['Read the exact saved draft','Approve or request changes','Edits return the copy to draft'],
    helpers:['Choose one saved item','Assign a current contributor or prepare an AI brief','Bring the result back for human review']
  };
  if(guides[view])host.querySelector('[data-workflow-guide]').innerHTML='<div class="desk-path" aria-label="Steps in this desk">'+
    guides[view].map((step,index)=>'<span><b>'+e(index+1)+'</b>'+e(step)+'</span>').join('')+'</div>';
  const recent=[...desk.items].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  const open=recent.filter(row=>row.status!=='done');
  const waiting=recent.filter(row=>phase(row)==='review');
  builderItem=null;builderKey='';chosenSource=null;
  function picker(label,rows,actionFor){
    context.innerHTML=select('builderItem',label,Object.fromEntries(rows.map(row=>[row.id,row.title])),rows[0].id);
    const set=()=>{
      const selected=rows.find(row=>row.id===context.querySelector('select').value);
      existingBuilder(selected,actionFor(selected));
      if(view==='review'&&phase(selected)==='review'&&desk.review&&actionFor(selected)==='approve')suggestions.innerHTML=button('Request changes','return',selected.id);
      if(view==='helpers'&&desk.delegate&&desk.helpers.length)suggestions.innerHTML=button('Assign a human helper','assign',selected.id);
    };
    context.querySelector('select').onchange=set;set();
  }
  if(view==='questions'){if(desk.delegate && desk.write){const params=new URLSearchParams(location.hash.split('?')[1]);const id=params.get('trail');const area=params.get('area');builderKey=id||area||'';questionForm(null,areaQuestion(area)||conversationStarter(id));}else host.remove();return;}
  if(view==='item'&&i.question){host.hidden=true;return;}
  if(view==='item'){existingBuilder(i,nextAction(i));return;}
  if(view==='review'&&waiting.length){
    if(desk.review)picker('Submitted draft',waiting,nextAction);
    else host.remove();
    return;
  }
  if(view==='conversations'&&desk.write){
    if(new URLSearchParams(location.hash.split('?')[1]||'').get('new')==='1'){
      builderKey='new-thread';startConversation();return;
    }
    const threads=recent.filter(row=>row.kind==='follow-up'||row.history?.some(h=>h.event==='Incoming conversation note'));
    if(threads.length){
      picker('Add a reply to',threads,()=>'reply');
      suggestions.innerHTML=button('Start a different conversation','new-thread');
    }else{builderKey='new-thread';startConversation();}
    return;
  }
  if(view==='helpers'&&desk.write){
    const eligible=open.filter(row=>!row.assigneeId||row.assigneeId===state.actor.id||desk.delegate);
    if(eligible.length){picker('Prepare a handover for',eligible,()=>'brief');return;}
  }
  if(view==='review'){
    const candidates=open.filter(row=>phase(row)==='draft'&&desk.write&&(!row.assigneeId||row.assigneeId===state.actor.id||desk.delegate));
    if(candidates.length){picker('Nothing queued. Prepare an existing draft',candidates,nextAction);return;}
    context.innerHTML='<p>No drafts are awaiting review. Prepare a sourced draft in Outreach or Content, then request review from its saved item.</p>'+
      '<div class="actions">'+link('outreach','Prepare outreach')+link('content','Draft an update')+'</div>';
    return;
  }
  if(!desk.write){if(view!=='review')host.remove();return;}
  if(['outreach','content'].includes(view)){
    const selected=new URLSearchParams(location.hash.split('?')[1]||'').get('area')||'local';
    context.innerHTML=select('areaContext','Start from a topic or place',Object.fromEntries(
      [...placeAreas,...issueAreas].map(area=>[area.key,area.title])),selected);
    context.querySelector('select').onchange=event=>{location.hash=view+'?area='+encodeURIComponent(event.target.value);};
  }
  if(view==='helpers'&&!open.some(row=>!row.assigneeId||row.assigneeId===state.actor.id||desk.delegate)){
    context.innerHTML='<p>There is no open item to hand over. Start with a sourced question or draft, then return here to assign one clear outcome.</p>'+
      '<div class="actions"><a class="button secondary" href="#media-monitor?tab=areas&period=365">Explore topics and places</a>'+link('questions','Capture a question')+'</div>';
    return;
  }
  if(view==='overview'){
    const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Brisbane',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const due=open.filter(row=>(!row.assigneeId||row.assigneeId===state.actor.id)&&row.due&&row.due<=today).sort((a,b)=>a.due.localeCompare(b.due))[0];
    const action=waiting.find(row=>desk.review&&(solo()||![row.authorId,row.submittedBy].includes(state.actor.id)));
    if(action||due)context.innerHTML='<p><strong>'+ (action?'Ready for your review':'Follow-up due')+'</strong> · '+itemLink(action||due)+'</p>';
  }
  const keys=deskStarters[view]||deskStarters.overview;
  suggestions.innerHTML=keys.map(key=>button(starters[key].label,'choose-starter',key)).join('');
  const initialSource=view==='national'?sources.find(row=>row[0]==='inquiries'):view==='sources'?sources[0]:view==='media'?library.find(row=>row[0].startsWith('directory-national-podcasts-')):null;
  selectStarter(keys[0],initialSource);
}



const onDemandReports = new Map();
function questionField(value=''){
  const questions = desk.items.filter(item=>item.question);
  return questions.length?select('questionId','Connect to a question',Object.fromEntries([['','No linked question'],...questions.map(item=>[item.id,item.title])]),value):'';
}
function iconButton(name,label,action,id=''){
  return '<button type="button" class="button secondary action-button" data-action="'+action+'" data-id="'+e(id)+'">'+actionIcon(name)+e(label)+'</button>';
}
function questionForm(item,starter){
  const q = item?.question ?? starter?.question ?? {};
  const fields = input('title','What question needs an answer?',item?.title??starter?.title,'text',true)+
    select('reach','Reach',{local:'Local',national:'National'},item?.reach??'local')+
    area('body','What you know, and why this matters',item?.body??starter?.body??'')+
    area('nextStep','What should a teammate bring back?',q.nextStep??'',600,true)+
    area('decision','What decision stays with you or the group?',q.decision??'',600)+
    input('topic','Public search terms, separated by commas',q.topic??'')+
    select('days','Report window',windows,q.days?.toString()??'30')+
    input('due','Next check-in',item?.due??'','date')+
    select('status','Question',{open:'Open',done:'Closed'},item?.status??'open')+
    '<label class="field full"><span><input type="checkbox" name="watch" value="yes" '+(q.watch?'checked':'')+'> Refresh the research report daily for this open question</span></label>'+
    '<details class="field full"><summary>Worked example · Island transport</summary><p>What would make the last ferry connection workable for residents who finish late? I know the transfer can be tight. We need to check the timetable and hear which missed connections people actually experience.</p><p>Ask a teammate to bring back the current timetable, the responsible operator and one answerable question. Keep any commitment to speak for residents or share their accounts with the group for a decision.</p><p>Search terms could be “ferry, Stradbroke Island, public transport”. Record the source and date when someone answers. Ask the people who raised it whether the answer addresses their problem.</p></details>';
  form(item?'Edit the question':'Capture what you know',
    'Give the next person enough context to act. Shared notes are visible to your 001 circle.',
    fields,'Save question',async data=>{
      const {topic,days,watch,nextStep,decision,...record} = data;
      const id = await save('save',{
        ...record, kind:'research', question:{topic,days:Number(days),watch:watch==='yes',nextStep,decision,links:q.links},
        ...(item?{itemId:item.id,version:item.version}:{})
      });
      location.hash='item/'+(item?.id??id);notice('Question saved.');
    });
}
function currentReport(item){
  const valid = report => report?.topic===item.question.topic && report.days===item.question.days;
  const latest = onDemandReports.get(item.id);
  const scheduled = desk.reports?.[item.id];
  return valid(latest) && (!valid(scheduled) || latest.checkedAt>=scheduled.checkedAt) ? latest : valid(scheduled) ? scheduled : null;
}
function questionPanel(item){
  const question=item.question, report=currentReport(item);
  const linked = desk.items.filter(row=>row.questionId===item.id);
  const checked = (item.history??[]).flatMap(event=>event.evidence?[event.evidence]:[]);
  const appearances = new Map(checked.filter(entry=>entry.type==='Appearance' &&
    Date.parse(entry.day)>=Date.now()-question.days*86_400_000 && Date.parse(entry.day)<=Date.now()
  ).map(entry=>[entry.person.toLowerCase()+'|'+entry.url,entry]));
  const appearanceList = [...appearances.values()].sort((a,b)=>b.day.localeCompare(a.day)).map(entry=>
    '<li>'+e(entry.person)+' · '+e(entry.role)+' · '+e(entry.day)+' · <a href="'+e(entry.url)+'" target="_blank" rel="noopener noreferrer">'+e(entry.programme)+'</a></li>').join('');
  const controls = desk.write ? iconButton('incoming','Log incoming contact','question-incoming',item.id)+
    iconButton('handover','Draft a follow-up','question-outreach',item.id)+
    (question.topic?iconButton('search','Search public feeds','research-now',item.id)+iconButton('search','Find more podcasts','research-shows',item.id):'')+
    iconButton('evidence','Add checked evidence','add-evidence',item.id) : '';
  const handover = (desk.delegate && desk.write?iconButton('question','Edit question','question-edit',item.id):'')+
    (desk.delegate && desk.helpers.length ? iconButton('handover','Assign teammate','assign',item.id) : '');
  return '<section class="panel"><h3>'+actionIcon('handover')+'Team handover</h3>'+
    '<p class="item-text">'+e(question.nextStep)+'</p><p><strong>Responsible</strong> · '+e(item.assigneeName||'Available to take on')+'</p>'+
    (question.decision?'<p class="item-text"><strong>Decision retained</strong> · '+e(question.decision)+'</p>':'')+
    (item.due?'<p>Next check-in '+e(item.due)+'</p>':'')+
    (question.links?.length?'<details><summary>Public sources carried forward</summary><ul>'+
      question.links.map(ref=>'<li><a href="'+e(ref.url)+'" target="_blank" rel="noopener noreferrer">'+e(ref.label)+' ↗</a></li>').join('')+'</ul></details>':'')+
    '<div class="actions">'+handover+
    (desk.write && item.status==='open' && (!item.assigneeId||item.assigneeId===state.actor.id)?button(item.assigneeId?'Release this question':'Take this question on','claim',item.id):'')+
    '</div></section><section class="panel"><h3>'+actionIcon('incoming')+'Conversation and evidence</h3>'+
    (linked.length?'<ul>'+linked.map(row=>'<li>'+itemLink(row)+' · '+e(kinds[row.kind])+'</li>').join('')+'</ul>':'<p>Incoming requests and outgoing drafts connected to this question appear here.</p>')+
    '<div class="actions">'+controls+'</div>'+
    (desk.write && question.topic?'<p class="small">Find more podcasts sends the public keywords to Apple Podcasts.</p>':'')+'</section>'+
    '<section class="panel" id="question-report" aria-live="polite">'+
    (report?reportView(report,desk.write,e):'<h3>'+actionIcon('report')+'Research report</h3><p>'+e(question.topic?'Run the search to see source links and feed coverage.':'Add public search terms to start collecting leads.')+'</p>')+
    (question.watch && item.status==='open'?'<p class="small">Daily watch · 6:30 am Brisbane time</p>':'')+'</section><div id="question-shows" aria-live="polite"></div>'+
    '<section class="panel"><h3>'+actionIcon('evidence')+'Checked appearances · '+e(windows[question.days])+'</h3>'+
    (appearanceList?'<ul class="research-results">'+appearanceList+'</ul>':'<p>Appearances checked by your team will appear here.</p>')+'</section>';
}
function evidenceForm(item,finding){
  const types=Object.fromEntries(['Appearance','Crossover','Answer or correction','Background'].map(type=>[type,type]));
  const fields=select('type','What did you confirm?',types,'Background')+
    input('day','Date of appearance or publication',finding?.day??'','date',true)+
    input('programme','Programme or publisher',finding?.publisher??'','text',true,180)+
    select('media','Media type',{'':'Choose where relevant',Traditional:'Traditional radio, TV or press',New:'New media or independent podcast'},'')+
    select('jurisdiction','Jurisdiction',{'':'Choose where relevant',Federal:'Federal','State / territory':'State or territory',Local:'Local council'},'')+
    input('url','Original link',finding?.url??'','url',true,1200)+
    input('person','Who took part?','','text',false,140)+
    input('role','Their office or role on that date','','text',false,180)+
    input('roleSource','Source for the role on that date','','url',false,1200)+
    area('note','Timestamp, what you confirmed and what remains open','',1500,true);
  form('Add checked evidence','For appearances, verify who actually spoke and link a public record for their office or role on that date.',fields,'Save checked evidence',async data=>{
    await save('step',{action:'evidence',itemId:item.id,version:item.version,...data});notice('Evidence added to the question.');
  });
}


document.addEventListener('click',async ev=>{
  if(ev.target.closest('#desks a,.workspace-brand'))drawer(false,false);
  const b=ev.target.closest('[data-action]');if(!b||!desk)return;const {action,id}=b.dataset;
  const i=desk.items.find(row=>row.id===(action==='review-finding'?itemId:id));
  try{
    if(['research-now','research-shows'].includes(action) && i?.question){
      const target=$(action==='research-now'?'#question-report':'#question-shows');
      const topic=i.question.topic,days=i.question.days;
      b.disabled=true;
      target.querySelector('[role=status]')?.remove();
      target.insertAdjacentHTML('afterbegin','<p role="status">Checking public sources…</p>');
      try {
        const result=await json('/api/001/research',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({topic,days,directory:action==='research-shows'})});
        if(action==='research-shows')target.innerHTML=showsView(result.shows,e);
        else {
          onDemandReports.set(i.id,result);
          target.innerHTML=reportView(result,desk.write,e);
        }
        if(target.isConnected)target.scrollIntoView({block:'nearest'});
      } catch(err) {
        target.querySelector('[role=status]').textContent=err.message;
      }
      return;
    }
    if(i?.question && ['question-edit','question-incoming','question-outreach','add-evidence','review-finding'].includes(action)){
      builderItem=i;builderKey=action+'-'+id;chosenSource=null;
      if(action==='question-edit')questionForm(i);
      if(action==='question-incoming')startConversation(i.id);
      if(action==='question-outreach')editor(null,'follow-up',null,'contact',i.id);
      if(action==='add-evidence'||action==='review-finding')evidenceForm(i,action==='review-finding'?currentReport(i)?.findings[Number(id)]:null);
      focusBuilder();return;
    }
    if(action==='new-outreach'||action==='new-content'){
      if(!desk.write)return;
      if(!$('#inline-fields'))return;
      selectStarter(action==='new-content'?'update':'contact',null,true);return;
    }
    if(action==='source-note'||action==='source-outreach'){
      const source=library.find(row=>row[0]===id);
      selectStarter(action==='source-note'?(view==='national'?'consultation':'verify'):(view==='media'?'media':'contact'),source,true);return;
    }
    if(action==='choose-starter'){selectStarter(id,chosenSource,true);return;}
    if(action==='new-thread'){const pick=$('[name=builderItem]');if(pick)pick.selectedIndex=-1;builderKey='new-thread';builderItem=null;startConversation();focusBuilder();return;}
    if(!i)throw Error('Open the latest work item.');
    builderItem=i;builderKey=action;chosenSource=null;
    if(action==='edit'){editor(i,i.kind);focusBuilder();return;}
    if(action==='brief'){brief(i);focusBuilder();return;}
    if(action==='copy-approved' && phase(i)==='approved'){await navigator.clipboard.writeText(i.body);notice('Approved copy is on your clipboard.');return;}
    if(action==='claim'){b.disabled=true;await save('claim',{itemId:id,version:i.version,claim:!i.assigneeId});render();notice('Responsibility updated.');return;}
    stepForm(i,action);focusBuilder();
  }catch(err){notice(err.message);}finally{b.disabled=false;}
});
addEventListener('hashchange',()=>{drawer(false,false);render();scrollTo(0,0);$('#screen-title').focus({preventScroll:true});});
try{
  await load();
  try{const rows=await json('/centre001-directory.json');if(!Array.isArray(rows))throw Error();library=[...sources,...rows];}
  catch{directoryFailed=true;}
  render();
}catch(err){main.innerHTML='<div class="content"><h2>Workspace unavailable</h2><p>'+e(err.message)+'</p><a href="https://members.p4a.xyz/">Membership centre</a></div>';}

