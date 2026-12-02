import test from 'node:test';
import assert from 'node:assert/strict';
import {renderMediaMonitor} from '../public/room001/media-monitor.mjs';
import {areaQuestion,issueAreas,placeAreas,matchesIssue,scopeOf} from '../public/room001/media-areas.mjs';

test('topics and places link sourced records to an editable question without calling counts audience reach',()=>{
  const previous=globalThis.location;
  const e=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const host={innerHTML:'',querySelector:()=>null,querySelectorAll:()=>[]};
  try {
    globalThis.location={hash:'#media-monitor?tab=areas&asof=2026-12-02&period=365'};
    renderMediaMonitor(host,{e,report:null,items:[],write:true});
    assert.equal(issueAreas.length,8);
    assert.equal(placeAreas.length,4);
    assert.equal((host.innerHTML.match(/class="area-character i/g)||[]).length,12);
    assert.match(host.innerHTML,/scope=local/);
    assert.match(host.innerHTML,/#questions\?area=homes/);
    assert.match(host.innerHTML,/counts do not estimate audience reach/);
    assert.match(host.innerHTML,/National housing system report/);
    assert.equal(areaQuestion('homes').question.days,90);
    assert.equal(areaQuestion('homes').question.links.length,1);
    assert.match(areaQuestion('local').question.nextStep,/council/);
    assert.equal(scopeOf('State / territory'),'state');
    assert.equal(scopeOf('State/territory'),'state');
    assert.equal(matchesIssue('homes',{topic:'Rent and mortgages'}),true);
    assert.equal(matchesIssue('homes',{topic:'Foreign affairs'}),false);
  } finally {globalThis.location=previous;}
});
