import test from 'node:test';
import assert from 'node:assert/strict';
import { api } from '../src/http.mjs';
import { createShowcaseState, fixtureActor } from '../src/webmaster-preview.mjs';
import { markVerifiedPilotOwner } from '../src/scoped-access.mjs';
import worker from '../src/pilot-worker.mjs';

test('the 001 hostname and existing membership entry both enforce the private login', async () => {
  for(const url of ['https://localcms001.p4a.xyz/','https://members.p4a.xyz/001']){
    const response=await worker.fetch(new Request(url),{PILOT_MODE:'private'});
    assert.equal(response.status,401);
    assert.equal(response.headers.get('location'),null);
  }
});

test('001 authorises reads, edits, replay and handover against the current grant', async () => {
  let state=createShowcaseState();
  state.people.push({id:'pilot-organiser',role:'organiser',name:'Test owner'});
  const owner=markVerifiedPilotOwner(state,{id:'pilot-organiser',role:'organiser',name:'Test owner'});
  const member=fixtureActor(state,'member');
  const other=fixtureActor(state,'chair');
  const store={read:async()=>state,compareAndSwap:async(revision,next)=>{
    if(state.revision!==revision)return false;
    state=next;return true;
  }};
  const origin='https://members.p4a.xyz';
  const request=(actor,path,body)=>api(new Request(origin+path,body?{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)}:{}),
    {mode:'pilot',store,getActor:async()=>actor});
  const cmd=(type,data)=>({id:crypto.randomUUID(),revision:state.revision,type,data});
  const send=(actor,command)=>request(actor,'/api/commands',command);
  const projection=async(actor,path='/api/bootstrap')=>(await request(actor,path)).json();
  const content={reach:'national',kind:'draft',title:'Fictional inquiry draft',body:'First draft',contact:'Test outlet',due:'2026-12-12',status:'open',source:'https://example.org/'};
  const create=cmd('centre001.save',content);
  assert.equal((await send(owner,create)).status,200);
  assert.equal((await send(owner,create)).status,200);
  assert.equal(state.groups.filter(g=>g.id==='localcms001').length,1);
  assert.equal(state.centre001Items.length,1);
  assert.equal((await projection(owner)).centre001.items[0].title,content.title);
  for(const endpoint of ['/api/bootstrap','/api/public','/api/export']){
    assert.equal(JSON.stringify(await projection(other,endpoint)).includes(content.title),false);
  }
  const grant={...state.accessControl.grants.find(g=>g.accountId===member.accountId && g.scope.kind==='group'),id:'centre-reader',scope:{kind:'group',id:'localcms001'},permissions:['centre001.view'],startsAt:'2020-01-01T00:00:00.000Z',endsAt:'2099-01-01T00:00:00.000Z'};
  state.accessControl.grants.push(grant);
  assert.equal((await projection(member)).centre001.write,false);
  assert.equal((await send(member,cmd('centre001.save',content))).status,403);
  grant.permissions.push('centre001.write');
  const item=state.centre001Items[0];
  const claim=cmd('centre001.claim',{itemId:item.id,version:1,claim:true});
  assert.equal((await send(member,claim)).status,200);
  assert.equal((await send(owner,cmd('centre001.claim',{itemId:item.id,version:2,claim:true}))).status,409);
  assert.equal((await send(member,cmd('centre001.save',{...content,itemId:item.id,version:1}))).status,409);
  assert.equal((await send(member,cmd('centre001.claim',{itemId:item.id,version:2,claim:false}))).status,200);
  assert.equal((await send(owner,cmd('centre001.claim',{itemId:item.id,version:3,claim:true}))).status,200);
  assert.equal((await send(owner,cmd('centre001.save',{...content,body:'Reviewed',status:'done',itemId:item.id,version:4}))).status,200);
  assert.equal((await projection(member,'/api/export')).centre001.items[0].body,'Reviewed');
  const step=(actor,action,extra={})=>send(actor,cmd('centre001.step',{itemId:item.id,version:state.centre001Items[0].version,action,...extra}));
  assert.equal((await step(member,'record',{note:'Sent'})).status,403);
  assert.equal((await step(owner,'assign',{targetId:other.id})).status,403);
  assert.equal((await step(owner,'assign',{targetId:member.id})).status,200);
  assert.equal((await send(member,cmd('centre001.save',{...content,itemId:item.id,version:state.centre001Items[0].version,helper:'Example AI'}))).status,200);
  assert.equal((await step(member,'submit')).status,200);
  assert.equal((await step(member,'approve')).status,403);
  assert.equal((await step(owner,'approve')).status,200);
  assert.equal((await send(member,cmd('centre001.save',{...content,itemId:item.id,version:state.centre001Items[0].version,body:'Revised copy'}))).status,200);
  assert.equal((await step(member,'record',{note:'Unreviewed edit'})).status,403);
  assert.equal((await step(member,'submit')).status,200);
  assert.equal((await step(owner,'approve')).status,200);
  assert.equal((await step(member,'record',{note:'Recorded a publication'})).status,200);
  assert.equal((await step(member,'record',{note:'Duplicate publication'})).status,403);
  assert.equal((await step(member,'reply',{note:'Reader requested a follow-up',due:'2026-12-14'})).status,200);
  assert.equal(state.centre001Items[0].phase,'recorded');
  assert.equal(state.centre001Items[0].due,'2026-12-14');
  assert.equal(state.centre001Items[0].history.at(-1).followUpDue,'2026-12-14');
  const incoming=cmd('centre001.save',{...content,kind:'follow-up',body:'',incomingNote:'Could we discuss an accessible venue?'});
  assert.equal((await send(member,incoming)).status,200);
  assert.equal((await send(member,incoming)).status,200);
  assert.equal(state.centre001Items.filter(row=>row.id==='work-'+incoming.id).length,1);
  assert.equal(state.centre001Items.at(-1).history[0].event,'Incoming conversation note');
  assert.equal(state.centre001Items[0].history.filter(h=>h.approvedDraft).at(-1).approvedDraft.body,'Revised copy');
  const question=cmd('centre001.save',{...content,kind:'research',question:{
    topic:'ferry',days:30,watch:true,nextStep:'Check the ferry connection',decision:'Group reviews any public response'
  }});
  assert.equal((await send(member,question)).status,403);
  assert.equal((await send(owner,question)).status,200);
  const questionId='work-'+question.id;
  const linked=cmd('centre001.save',{...content,kind:'follow-up',body:'',questionId,
    incomingNote:'Can someone explain the service change?',replyScope:'reply'});
  assert.equal((await send(member,linked)).status,200);
  assert.equal(state.centre001Items.at(-1).questionId,questionId);
  assert.equal(state.centre001Items.at(-1).history[0].replyScope,'reply');
  const appearance={itemId:questionId,version:1,action:'evidence',type:'Appearance',day:'2026-12-01',
    programme:'Local radio',person:'Fictional office holder',role:'Councillor',url:'https://example.org/episode',note:'The guest answered the timetable question.'};
  assert.equal((await send(member,cmd('centre001.step',appearance))).status,400);
  assert.equal((await send(member,cmd('centre001.step',{...appearance,roleSource:'https://example.org/appointments'}))).status,200);
  assert.equal(state.centre001Items.find(row=>row.id===questionId).history.at(-1).evidence.role,'Councillor');
  state.accessControl.grants.find(g=>g.id===grant.id).status='revoked';
  assert.equal((await send(member,claim)).status,403);
  assert.equal((await projection(member)).centre001,undefined);
});
