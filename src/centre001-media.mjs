import { findShows, plain, scan } from './centre001-research.mjs';

const pmArchive='https://www.pm.gov.au/media';
const zoneDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Brisbane',year:'numeric',month:'2-digit',day:'2-digit'});
const primaryFeeds=[
  {name:'Lamestream',homepage:'https://www.lamestream.com.au/tag/podcasts/',url:'https://www.lamestream.com.au/tag/podcasts/rss/'},
  {name:'The Moment with Myf Warhurst',homepage:'https://shows.acast.com/the-moment-with-myf-warhurst',url:'https://feeds.acast.com/public/shows/the-moment-with-myf-warhurst'},
  {name:'Democracy Sausage',homepage:'https://shows.acast.com/democracy-sausage',url:'https://feeds.acast.com/public/shows/democracy-sausage'}
];
const queries=['Australian politics independent','Australian housing podcast','Australian current affairs media'];
const issue=/politic|electoral|government|parliament|minister|housing|renters?|council|regulation|public service|accountab|citizens?|complaint|cost of living|polic(?:y|ies)/i;
const bridge=/cross[\s-]?over|special collaborat|guest host|co[\s-]?host of|founder of|previous appearance|joins (?:us|the show).{0,80}podcast|from the .{2,45} podcast/i;

function allowedFeed(value) {
  try {
    const url=new URL(value);
    if (url.protocol!=='https:' || url.port || url.username || url.password || url.search || url.hash) return '';
    if (url.hostname==='feeds.acast.com' && /^\/public\/shows\/[a-z0-9][a-z0-9-]{1,120}\/?$/i.test(url.pathname)) return url.href;
    if (url.hostname==='rss.acast.com' && /^\/[a-z0-9][a-z0-9-]{1,120}\/?$/i.test(url.pathname)) return 'https://feeds.acast.com/public/shows'+url.pathname;
    if (url.hostname==='www.omnycontent.com' && /^\/d\/playlist\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/podcast\.rss$/i.test(url.pathname)) return url.href;
    return '';
  } catch { return ''; }
}

export function archiveInterviews(html) {
  const records=[];
  for (const row of html.split('class="media-item-container').slice(1)) {
    const heading=row.match(/<h3 class="card-title"><a href="(\/media\/[a-z0-9-]+)"[^>]*>([^<]{1,220})<\/a><\/h3>/i);
    const date=Date.parse(row.match(/<time datetime="([^"]+)"/)?.[1] ?? '');
    if (!heading || !Number.isFinite(date)) continue;
    const title=plain(heading[2]);
    const match=title.match(/^(Radio|Television|TV|Podcast|Video|Online)\s+interview\s*[-–—:]\s*(.+)/i);
    if (!match || !/class="card-text area">Transcript</i.test(row)) continue;
    records.push({date:zoneDate.format(date),outlet:match[2],format:match[1],
      url:new URL(heading[1],pmArchive).href, title});
  }
  return records;
}

async function readArchive(page,fetcher) {
  const url=page ? pmArchive+'?page='+page : pmArchive;
  const response=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(7000)});
  if (!response.ok) throw Error('PM archive unavailable');
  const html=await response.text();
  if (!html.includes('class="media-item-container')) throw Error('PM archive layout changed');
  return archiveInterviews(html);
}

const recent=(rows,cutoff,limit)=>rows.filter(row=>row.date>=cutoff).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,limit);
const unique=(rows,key='url')=>[...new Map(rows.map(row=>[row[key],row])).values()];

export async function discoverMedia(previous={},now=new Date(),fetcher=fetch) {
  const date=zoneDate.format(now);
  const cutoff=zoneDate.format(+now-365*86400_000);
  const archiveRequest=Promise.allSettled([0,1,2].map(page=>readArchive(page,fetcher)));
  const directory=await Promise.allSettled(queries.map(query=>findShows(query,fetcher)));
  const previouslySeen=new Map((previous.sources??[]).map(row=>[row.url,row]));
  const discovered=directory.flatMap((result,index)=>(result.value??[]).map(source=>({
    title:source.title,publisher:source.publisher,url:source.url,feed:allowedFeed(source.feed),
    query:queries[index],firstSeen:previouslySeen.get(source.url)?.firstSeen??date,lastSeen:date
  })));
  const sources=unique([...(previous.sources??[]),...discovered]).sort((a,b)=>b.lastSeen.localeCompare(a.lastSeen)).slice(0,48);
  const extra=sources.filter(source=>source.feed&&!primaryFeeds.some(feed=>feed.url===source.feed));
  const slice=extra.length ? Math.floor(+now/86400_000)%extra.length : 0;
  const rotating=unique([...extra.slice(slice),...extra.slice(0,slice)],'feed').slice(0,3)
    .map(show=>({name:show.title,homepage:show.url,url:show.feed}));
  const watched=[...primaryFeeds,...rotating];
  const [archive,feeds]=await Promise.all([archiveRequest,Promise.allSettled(watched.map(feed=>scan(feed,fetcher)))]);
  const crossovers=feeds.flatMap((result,index)=>(result.value?.items??[]).flatMap(item=>{
    const metadata=item.title+' '+item.description;
    if (!issue.test(metadata)||!bridge.test(metadata)) return [];
    return [{title:item.title,date:zoneDate.format(item.date),publisher:watched[index].name,url:item.url}];
  }));
  return {
    checkedAt:now.toISOString(), sources,
    interviews:recent(unique([...(previous.interviews??[]),...archive.flatMap(page=>page.value??[])]),cutoff,90),
    crossovers:recent(unique([...(previous.crossovers??[]),...crossovers]),cutoff,90),
    coverage:[
      {label:'Prime Minister’s media archive',count:archive.filter(result=>result.status==='fulfilled').length,total:archive.length,unit:'archive pages'},
      {label:'Podcast directory discovery',count:directory.filter(result=>result.status==='fulfilled').length,total:directory.length,unit:'searches'},
      ...watched.map((feed,index)=>({label:feed.name,count:feeds[index].value?.items.length??0,unit:'dated episodes',available:feeds[index].status==='fulfilled'}))
    ]
  };
}

export async function refreshMediaMonitor(store,now=new Date(),fetcher=fetch) {
  const first=await store.read();
  const previous=first.centre001Media??{};
  const report=await discoverMedia(previous,now,fetcher);
  for (let attempt=0;attempt<3;attempt++){
    const state=await store.read();
    if (state.centre001Media?.checkedAt >= report.checkedAt) return state.centre001Media;
    if (await store.compareAndSwap(state.revision,{...state,centre001Media:report,revision:state.revision+1})) return report;
  }
  throw Error('The workspace changed during the media refresh. Try again.');
}
