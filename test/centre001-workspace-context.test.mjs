import test from 'node:test';
import assert from 'node:assert/strict';
import {workspaceSeed} from '../public/room001/workspace-context.mjs';
import {workspaceQueues} from '../public/room001/workspace-queues.mjs';

test('topic and place starters carry an original source into editable work',()=>{
  const outreach=workspaceSeed({areaKey:'homes',kind:'follow-up'});
  assert.match(outreach.title,/Homes and cost of living/);
  assert.match(outreach.body,/current record/);
  assert.match(outreach.body,/nhsac\.gov\.au/);
  assert.equal(outreach.reach,'local');
  const update=workspaceSeed({areaKey:'federal',kind:'draft'});
  assert.equal(update.reach,'national');
  assert.match(update.body,/What is confirmed/);
  assert.match(update.body,/electorate\.aec\.gov\.au/);
  const incoming=workspaceSeed({areaKey:'local',kind:'incoming'});
  assert.match(incoming.title,/Incoming about Local council/);
  assert.equal(workspaceSeed({areaKey:'unknown'}),null);
});

test('workspace queues separate review decisions, delegated work and due follow-ups',()=>{
  const item=(id,phase,assigneeId,authorId='other')=>({id,phase,assigneeId,authorId,submittedBy:authorId,status:'open',updatedAt:'2026-12-02T00:00:00Z',due:''});
  const items=[item('review-other','review','helper'),item('review-own','review','me','me'),
    item('approved-helper','approved','helper'),item('approved-me','approved','me'),
    {...item('due-unassigned','recorded',''),due:'2026-12-03'},item('draft-unassigned','draft','')];
  const team=workspaceQueues(items,'me',{owner:true,review:true,write:true,helpers:[{id:'helper'}]},'2026-12-03');
  assert.deepEqual(team.review.map(row=>row.id),['review-other']);
  assert.deepEqual(team.approved.map(row=>row.id),['approved-me']);
  assert.deepEqual(team.due.map(row=>row.id),['due-unassigned']);
  assert.deepEqual(team.waitingReview.map(row=>row.id),['review-own']);
  assert.deepEqual(team.delegated.map(row=>row.id),['approved-helper']);
  assert.deepEqual(team.available.map(row=>row.id),['draft-unassigned']);
  const solo=workspaceQueues([item('review-own','review','','me')],'me',
    {owner:true,review:true,write:true,helpers:[]},'2026-12-03');
  assert.equal(solo.review.length,1);
});
