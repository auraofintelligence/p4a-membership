import test from 'node:test';
import assert from 'node:assert/strict';
import { collectResearch, researchReport, refreshWatches } from '../src/centre001-research.mjs';

const now = new Date('2026-12-02T20:30:00Z');
const feed = '<rss><channel><item><title>Ferry &amp; bus today</title><description><![CDATA[<p>Councillor interview</p>]]></description>'+
  '<pubDate>Tue, 01 Dec 2026 10:00:00 GMT</pubDate><link>https://example.com/episode?utm_source=feed</link></item>'+
  '<item><title>Ferry in September</title><link>https://example.com/older</link><pubDate>Sat, 19 Sep 2026 10:00:00 GMT</pubDate></item></channel></rss>';
const fetcher = async url => {
  assert.ok(new URL(url).origin === 'https://www.abc.net.au' || new URL(url).origin === 'https://feeds.acast.com');
  return url.includes('hellosport') ? new Response(null,{status:503}) : new Response(feed);
};

test('research windows deduplicate source URLs and disclose unavailable feeds', async () => {
  const collection=await collectResearch(fetcher);
  const recent=researchReport(collection,'ferry, public transport',30,now);
  assert.equal(recent.matches,1);
  assert.equal(recent.findings[0].title,'Ferry & bus today');
  assert.equal(recent.findings[0].url,'https://example.com/episode');
  assert.equal(researchReport(collection,'councillor interview',30,now).matches,1);
  assert.equal(researchReport(collection,'ferry',90,now).matches,2);
  assert.equal(recent.coverage[2].status,'unavailable');
});

test('scheduled reports preserve new human changes and skip watches paused in flight', async () => {
  let state={revision:2,centre001Items:[{id:'q',status:'open',body:'Private founder notes',question:{watch:true,topic:'ferry',days:30}}]};
  let attempts=0;
  const store={read:async()=>structuredClone(state),compareAndSwap:async(revision, next)=>{
    assert.equal(revision,state.revision);
    if (attempts++===0){
      state={...state,revision:revision+1,centre001Items:[{...state.centre001Items[0],status:'done'}]};
      return false;
    }
    state=next;
    return true;
  }};
  await refreshWatches(store,now,fetcher);
  assert.equal(state.centre001Items[0].status,'done');
  assert.deepEqual(state.centre001Reports,{});
  await refreshWatches(store,now,async()=>assert.fail('A closed question must not fetch public feeds'));
});
