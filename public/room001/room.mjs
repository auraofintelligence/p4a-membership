import {sources} from './sources.mjs';
const $=s=>document.querySelector(s);
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const desks={
  overview:['Command centre',0],sources:['Source library',1],media:['Media directories',6],national:['National opportunities',7],
  outreach:['Outreach desk',2],content:['Content drafts',3],conversations:['Conversations',4],review:['Review queue',5],helpers:['Helpers & handovers',8],
};
const phases={draft:'Draft',review:'Awaiting review',approved:'Approved',recorded:'Action recorded'};
const kinds={research:'Research note',draft:'Content draft','follow-up':'Outreach'};
const sprite=id=>'<span aria-hidden="true" class="sprite s'+id+'"></span>';
const button=(label,action,id='',secondary=true)=>'<button type="button" class="button'+(secondary?' secondary':'')+'" data-action="'+action+'" data-id="'+e(id)+'">'+e(label)+'</button>';
const link=(key,label=desks[key][0])=>'<a class="button secondary" href="#'+key+'">'+e(label)+'</a>';
const itemLink=i=>'<a class="item-link" href="#item/'+encodeURIComponent(i.id)+'">'+e(i.title)+'</a>';
const phase=i=>i.phase||'draft';
const when=value=>new Date(value).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short'});
const input=(name,label,value='',type='text',required=false,max=140)=>'<label class="field"><span>'+label+'</span><input name="'+name+'" type="'+type+'" maxlength="'+max+'" value="'+e(value)+'" '+(required?'required':'')+'></label>';
const area=(name,label,value='',max=4000,required=false)=>'<label class="field full"><span>'+label+'</span><textarea rows="5" name="'+name+'" maxlength="'+max+'" '+(required?'required':'')+'>'+e(value)+'</textarea></label>';
const select=(name,label,options,value)=>'<label class="field"><span>'+label+'</span><select name="'+name+'">'+Object.entries(options).map(([k,v])=>'<option value="'+e(k)+'" '+(k===value?'selected':'')+'>'+e(v)+'</option>').join('')+'</select></label>';
let state,desk,library=[...sources],directoryFailed=false,view='overview',itemId='',toastTimer;
const menu=$('#sidebar'),dialog=$('#editor'),main=$('#view'),mobile=matchMedia('(max-width:960px)');
function notice(message){$('#toast').textContent=message;$('#toast').className='visible';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').className='',5000);}
async function json(path,options){const r=await fetch(path,{credentials:'same-origin',...options});const d=await r.json();if(!r.ok)throw Object.assign(Error(d.error||'Request failed.'),{status:r.status});return d;}
async function load(){state=await json('/api/bootstrap');desk=state.centre001;if(!desk)throw Error('Your account needs access to Command Centre 001.');}
const pending=new Map();
async function save(type,data){
  const key=JSON.stringify([type,data]);const id=pending.get(key)||crypto.randomUUID();pending.set(key,id);
  try{await json('/api/commands',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'centre001.'+type,id,revision:state.revision,data})});await load();pending.delete(key);return 'work-'+id;}
  catch(err){if(err.status===409){await load();render();}throw err;}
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
  const group=(name,keys)=>'<div class="nav-group"><p class="nav-heading">'+name+'</p>'+keys.map(key=>'<a href="#'+key+'" '+(view===key?'aria-current="page"':'')+'>'+sprite(desks[key][1])+desks[key][0]+'</a>').join('')+'</div>';
  $('#desks').innerHTML=group('Explore',['overview','sources','media','national'])+group('Your workspace',['outreach','content','conversations','review','helpers']);
}
function cards(items,empty){
  return items.length?'<div class="project-grid work-cards">'+items.map(i=>'<article class="project-card"><span class="source-category">'+e(kinds[i.kind])+' · '+e(i.reach)+'</span><h3>'+itemLink(i)+'</h3><p>'+e(i.contact||i.place||'')+'</p><span class="phase">'+phases[phase(i)]+'</span><p class="small">'+e(i.assigneeName||'Unassigned')+(i.due?' · Follow up '+e(i.due):'')+'</p></article>').join('')+'</div>':'<div class="empty-state"><p>'+e(empty)+'</p></div>';
}
function journey(){
  const steps=[['sources','Find a source'],['outreach','Prepare outreach'],['review','Human review'],['conversations','Log contact & replies']];
  return '<section class="journey"><h2>Outreach flow</h2><ol>'+steps.map(([key,label])=>'<li><a href="#'+key+'">'+sprite(desks[key][1])+e(label)+'</a></li>').join('')+'</ol></section>';
}
function overview(){
  const tiles=[['outreach','Prepare a contact or follow-up'],['content','Write and revise material'],['conversations','Pick up a reply'],['review','Check work before it goes out'],['helpers','Hand work to a person or AI'],['national','Explore federal sources']];
  const waiting=desk.items.filter(i=>phase(i)==='review');
  return '<section class="dashboard-hero"><img src="/room001/point-lookout.jpg" alt="Main Beach from Point Lookout on Minjerribah"><p class="eyebrow">P4A · Local and national</p><h2>Your local<br>command centre.</h2><div class="actions hero-actions">'+link('outreach','Open outreach desk')+link('media','Browse media')+link('sources','Open source library')+'</div></section><p class="photo-credit"><a href="https://commons.wikimedia.org/wiki/File:View_of_Main_Beach_from_Point_Lookout_(North_Stradbroke_Island).JPG">Main Beach, Point Lookout</a> · S. Newrick · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · cropped and overlaid.</p><div class="content">'+journey()+'<section class="command-actions"><div class="panel-head"><h2>Your workspace</h2></div><div class="command-grid">'+tiles.map(([key,copy])=>'<a class="command-action desk-link" href="#'+key+'">'+sprite(desks[key][1])+'<span><strong>'+desks[key][0]+'</strong><small>'+copy+'</small></span><span class="command-arrow" aria-hidden="true">↗</span></a>').join('')+'</div></section><div class="panel-head"><h2>Pick up your work</h2>'+link('review',waiting.length+' awaiting review')+'</div>'+cards([...desk.items].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,6),'Choose a source or start an outreach draft to begin.')+'</div>';
}
function libraryView(){
  const pool=library.filter(r=>view==='national'?r[1]==='national':view==='media'?r[0].startsWith('directory-'):true);
  const categories=[...new Set(pool.map(r=>r[3]))].sort();
  const filterUrl=new URLSearchParams(location.hash.split('?')[1]||'');
  main.innerHTML='<div class="content">'+title(view)+'<div class="toolbar media-toolbar">'+input('search','Search sources','','search')+select('category','Directory',Object.fromEntries([['','All directories'],...categories.map(k=>[k,k])]),'')+select('reach','Reach',{'':'All places',local:'Local',national:'National'},filterUrl.get('reach')||'')+'</div><p id="count" aria-live="polite"></p><div id="matches" class="project-grid source-grid"></div><button class="button secondary" id="more" hidden>More sources</button>'+(directoryFailed?'<p role="alert">The full Redlands directory could not load. Refresh to try again.</p>':'')+'</div>';
  let limit=12;
  function filter(){
    const term=main.querySelector('[name=search]').value.trim().toLowerCase();const category=main.querySelector('[name=category]').value,reach=main.querySelector('[name=reach]').value;
    const rows=pool.filter(r=>(!category||r[3]===category)&&(!reach||reach===r[1])&&(r[2]+' '+r[3]+' '+(r[5]||'')).toLowerCase().includes(term));
    $('#count').textContent=rows.length+' sources';$('#more').hidden=limit>=rows.length;
    $('#matches').innerHTML=rows.slice(0,limit).map(r=>'<article class="project-card media-card"><span class="source-category">'+e(r[1])+' · '+e(r[3])+'</span><h3>'+e(r[2])+'</h3><p>'+e(r[5]||'')+'</p><div class="actions"><a href="'+e(r[4])+'" target="_blank" rel="noopener noreferrer">Open source ↗</a>'+(r[6]?'<a href="'+e(r[6])+'" target="_blank" rel="noopener noreferrer">Contact route ↗</a>':'')+'</div>'+(desk.write?'<div class="actions">'+button('Prepare outreach','source-outreach',r[0],false)+button('Save research note','source-note',r[0])+'</div>':'')+'</article>').join('');
  }
  main.querySelector('.toolbar').oninput=()=>{limit=12;filter();};$('#more').onclick=()=>{limit+=24;filter();};filter();
}
function title(key){return '<div class="route-heading">'+sprite(desks[key][1])+'<h2>'+desks[key][0]+'</h2></div>';}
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
  const history=(i.history||[]).map(h=>'<li><strong>'+e(h.event)+'</strong> · '+e(h.by)+'<br><small>'+e(when(h.at))+'</small>'+(h.note?'<p class="log-note">'+e(h.note)+'</p>':'')+(h.approvedDraft?'<details><summary>Approved copy</summary><p class="item-text">'+e(h.approvedDraft.body)+'</p><p>'+e(h.approvedDraft.contact)+'</p></details>':'')+'</li>').join('');
  return '<div class="content"><article class="panel"><div class="panel-head"><div><p class="eyebrow">'+e(kinds[i.kind])+' · '+e(i.reach)+'</p><h2>'+e(i.title)+'</h2></div>'+link('overview','Dashboard')+'</div>'+flow(i)+'<p>'+e(i.contact||i.place||'')+'</p><p class="item-text">'+e(i.body)+'</p>'+(i.source?'<a href="'+e(i.source)+'" target="_blank" rel="noopener noreferrer">Supporting source ↗</a>':'')+'<p class="meta">Responsible: '+e(i.assigneeName||'Unassigned')+(i.due?' · Follow up '+e(i.due):'')+(i.helper?' · AI assistance: '+e(i.helper):'')+'</p><div class="actions">'+controls+'</div></article><section class="panel"><h2>Handover</h2><div class="actions">'+(desk.write&&(!i.assigneeId||i.assigneeId===state.actor.id)&&i.status!=='done'?button(i.assigneeId?'Release my item':'Take this on','claim',i.id):'')+(desk.delegate&&desk.helpers.length?button('Assign a helper','assign',i.id):'')+(desk.write&&own?button('Prepare AI brief','brief',i.id):'')+'</div></section><section class="panel"><h2>Conversation & decision history</h2>'+(history?'<ol class="history">'+history+'</ol>':'<p>Earlier saved item. New actions are recorded here.</p>')+'</section></div>';
}
function render(){
  if(!desk)return;
  const hash=location.hash.slice(1).split('?')[0];let [key,id]=hash.split('/');
  if(key==='centre001') key=id==='national'?'national':id==='local'?'sources':'overview';
  view=Object.hasOwn(desks,key)||key==='item'?key:'overview';itemId=id||'';nav();
  $('#screen-title').textContent=desks[view]?.[0]||'Work item';document.title=$('#screen-title').textContent+' · P4A 001';
  $('#identity').textContent=state.actor.name+' · '+(desk.owner?'Workspace owner':desk.review?'Reviewer':desk.write?'Contributor':'Reader');$('#identity').classList.add('connected');$('#quick').hidden=!desk.write;
  if(['national','media','sources'].includes(view))return libraryView();
  if(view==='overview'){main.innerHTML=overview();return;}
  if(view==='item'){main.innerHTML=itemView(desk.items.find(i=>i.id===itemId));return;}
  const items=[...desk.items].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  const copy={outreach:'Choose a source, prepare the message, then request review.',content:'Keep the copy, intended channel and approval together.',conversations:'Open an item to log a reply or pick up its next follow-up.',review:'Open a submitted draft to read the exact text and record a decision.',helpers:'Choose an item to take it on, assign a contributor or prepare a brief for an AI helper.'};
  const rows=items.filter(i=>view==='outreach'?i.kind==='follow-up':view==='content'?i.kind==='draft':view==='review'?phase(i)==='review':view==='conversations'?i.kind==='follow-up'||i.history?.some(h=>h.event==='Incoming conversation note'):true);
  main.innerHTML='<div class="content">'+title(view)+'<p>'+copy[view]+'</p><div class="actions">'+(desk.write&&view==='outreach'?button('Prepare outreach','new-outreach','',false)+link('sources','Choose a source'):desk.write&&view==='content'?button('Start a content draft','new-content','',false):'')+'</div>'+(view==='helpers'?'<section class="panel"><h3>Who can do what</h3><p>Contributors draft and log replies. An authorised human approves the copy. AI helpers work from a brief you choose to share.</p><p>'+e(desk.delegate?(desk.helpers.length?desk.helpers.map(h=>h.name).join(', ')+' can receive a handover.':'You can work solo now. Assignments become available when another contributor has a 001 account.'): 'Your access is shown beside your name.')+'</p></section>':'')+cards(rows,'No items here yet.')+'</div>';
}

let onSubmit,returnFocus;
function form(title,copy,fields,confirm,handler){
  returnFocus=document.activeElement;onSubmit=handler;
  dialog.innerHTML='<form><div class="panel-head"><h2 id="editor-title">'+e(title)+'</h2><button class="button secondary" type="button" data-close>Close</button></div><p>'+e(copy)+'</p><div class="form-grid">'+fields+'</div><p id="editor-error" role="alert"></p><div class="editor-actions"><button type="submit" class="button">'+e(confirm)+'</button></div></form>';
  dialog.showModal();dialog.querySelector('[data-close]').onclick=()=>dialog.close();
}
dialog.addEventListener('close',()=>{if(returnFocus?.isConnected)returnFocus.focus();});
dialog.onsubmit=async ev=>{ev.preventDefault();const f=ev.target,submit=f.querySelector('[type=submit]');submit.disabled=true;$('#editor-error').textContent='';
  try{await onSubmit(Object.fromEntries(new FormData(f)));dialog.close();render();}
  catch(err){$('#editor-error').textContent=err.message;}finally{submit.disabled=false;}
};
function editor(i,kind,source){
  const record=i||{};const title=record.title||source?.[2]||'';
  const fields=input('title','Title',title,'text',true)+select('kind','Desk',kinds,record.kind||kind)+
    input('contact','Recipient, outlet or publishing channel',record.contact||source?.[2]||'','text',false,180)+
    select('reach','Reach',{local:'Local',national:'National'},record.reach||source?.[1]||(view==='national'?'national':'local'))+
    input('contactUrl','Public contact route (optional)',record.contactUrl||source?.[6]||'','url',false,1200)+input('place','Place or electorate',record.place||'')+input('due','Follow-up date',record.due||'','date')+
    area('body','Draft or research notes',record.body||'')+input('source','Source link',record.source||source?.[4]||'','url',false,1200)+
    input('helper','AI helper used (optional)',record.helper||'','text',false,100)+
    select('status','Work item',{open:'Open',done:'Closed'},record.status||'open');
  form(i?'Edit draft':kinds[kind],i?'Saving revised copy returns it to Draft for review.':'This saves a draft in your circle.',fields,'Save draft',async data=>{
    const id=await save('save',i?{...data,itemId:i.id,version:i.version}:data);
    location.hash='item/'+(i?.id||id);notice('Draft saved.');
  });
}
function stepForm(i,action){
  const titles={approve:'Approve this copy',return:'Request changes',record:i.kind==='draft'?'Record publication':'Record outbound contact',reply:'Log incoming reply',assign:'Assign a human helper',submit:'Request human review'};
  const copy={approve:solo()?'You are the solo owner. Confirm you reviewed this exact copy. Your decision is recorded.':'Your approval applies to this exact copy. Edits require a new review.',return:'Describe the change the drafter should make.',record:'Record what you have already sent or published through the external channel.',reply:'Summarise the reply, who it came from and any agreed next step.',assign:'The selected contributor becomes responsible for this item.',submit:'The current draft will appear in the human review queue.'};
  const draft=['submit','approve'].includes(action)?'<section class="panel field full"><strong>'+e(i.title)+'</strong><p>'+e(i.contact||i.place||'')+'</p><p class="item-text">'+e(i.body)+'</p>'+(i.helper?'<p>AI assistance: '+e(i.helper)+'</p>':'')+'</section>':'';
  const fields=action==='assign'?select('targetId','Contributor',Object.fromEntries(desk.helpers.map(h=>[h.id,h.name])),i.assigneeId):draft+
    area('note',action==='record'?'Channel, recipient and outcome':action==='reply'?'Conversation note':'Decision note','',1500,['record','reply','return'].includes(action));
  form(titles[action],copy[action],fields,titles[action],async data=>{
    await save('step',{action,itemId:i.id,version:i.version,...data});notice('Added to the item history.');
  });
}
function brief(i){
  const fields=input('helper','AI helper name','','text',true,100)+area('brief','Instructions to share','Prepare a draft for human review.\nTask: '+i.title+'\nPublic source: '+(i.source||'[add a source]')+'\nReturn the draft and facts that need checking.',1500,true);
  form('Brief an AI helper','Choose what to share. A copy of the brief and the helper name stays in the item history. Paste the brief into your AI tool yourself.',fields,'Save brief & copy',async data=>{
    await save('step',{action:'brief',itemId:i.id,version:i.version,note:data.brief,helper:data.helper});
    try{await navigator.clipboard.writeText(data.brief);notice('Brief saved and copied. Paste the returned draft into Edit draft.');}
    catch{notice('Brief saved. Copy it from the item history.');}
  });
}
document.addEventListener('click',async ev=>{
  if(ev.target.closest('#desks a,.workspace-brand'))drawer(false,false);
  const b=ev.target.closest('[data-action]');if(!b||!desk)return;const {action,id}=b.dataset;
  const i=desk.items.find(row=>row.id===id);
  try{
    if(action==='new-outreach'||action==='new-content')return editor(null,action==='new-content'?'draft':'follow-up');
    if(action==='source-note'||action==='source-outreach')return editor(null,action==='source-note'?'research':'follow-up',library.find(row=>row[0]===id));
    if(!i)throw Error('Open the latest work item.');
    if(action==='edit')return editor(i,i.kind);
    if(action==='brief')return brief(i);
    if(action==='copy-approved' && phase(i)==='approved'){await navigator.clipboard.writeText(i.body);notice('Approved copy is on your clipboard.');return;}
    if(action==='claim'){b.disabled=true;await save('claim',{itemId:id,version:i.version,claim:!i.assigneeId});render();notice('Responsibility updated.');return;}
    stepForm(i,action);
  }catch(err){notice(err.message);}finally{b.disabled=false;}
});
addEventListener('hashchange',()=>{if(dialog.open)dialog.close();drawer(false,false);render();scrollTo(0,0);$('#screen-title').focus({preventScroll:true});});
try{
  await load();render();
  try{const rows=await json('/centre001-directory.json');if(!Array.isArray(rows))throw Error();library=[...sources,...rows];}
  catch{directoryFailed=true;}
  if(['national','media','sources'].includes(view))libraryView();
}catch(err){main.innerHTML='<div class="content"><h2>Workspace unavailable</h2><p>'+e(err.message)+'</p><a href="https://members.p4a.xyz/">Membership centre</a></div>';}

