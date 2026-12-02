import test from 'node:test';
import assert from 'node:assert/strict';
import { discoverMedia } from '../src/centre001-media.mjs';

test('monitor keeps official interview leads distinct and only scans eligible public podcast feeds', async () => {
  const row=(title,path,kind)=>'<div class="media-item-container"><h3 class="card-title"><a href="/media/'+path+
    '" hreflang="en">'+title+'</a></h3><time datetime="2026-12-01T20:30:00Z"></time><div class="card-text area">'+kind+'</div></div>';
  const podcastFeed='<item><title>Housing and a guest co-host</title><pubDate>Tue, 1 Dec 2026 12:00:00 GMT</pubDate>'+
    '<link>https://example.org/episode</link><description>A crossover on housing policy</description></item>';
  const calls=[];
  const result=await discoverMedia({},new Date('2026-12-02T04:00:00Z'),async (value,options)=>{
    const url=new URL(value);
    calls.push(url.href);
    assert.equal(options.redirect,'error');
    if(url.host==='www.pm.gov.au')return new Response(row('Radio interview - Sample outlet','sample','Transcript')+
      row('Press conference - Canberra','statement','Transcript'));
    if(url.host==='itunes.apple.com')return Response.json({results:[
      {collectionName:'Public show',collectionViewUrl:'https://podcasts.apple.com/au/podcast/good/id123',feedUrl:'https://rss.acast.com/public-show'},
      {collectionName:'Outside approved hosts',collectionViewUrl:'https://podcasts.apple.com/au/podcast/other/id456',feedUrl:'https://internal.example/feeds/rss'}
    ]});
    return new Response(podcastFeed);
  });
  assert.equal(result.interviews.length,1);
  assert.equal(result.interviews[0].date,'2026-12-02');
  assert.equal(result.interviews[0].person,undefined);
  assert.equal(result.crossovers.length,1);
  assert.equal(result.sources.length,2);
  assert.ok(calls.includes('https://feeds.acast.com/public/shows/public-show'));
  assert.ok(calls.every(url=>!url.includes('internal.example')));
});
