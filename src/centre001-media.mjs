import { findShows, plain, scan } from './centre001-research.mjs';
import { ministrySource, portfolios, readMinistry, readPublicArchive, scanPortfolio } from './centre001-portfolios.mjs';
import { indexWatch, interviewFeeds, matchInterviewLeads } from './centre001-press-feeds.mjs';
import { federalMinistry } from '../public/room001/media-ministry.mjs';

const pmArchive='https://www.pm.gov.au/media';
const zoneDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Brisbane',year:'numeric',month:'2-digit',day:'2-digit'});
const primaryFeeds=[
  {name:'Kevin Rudd’s media archive',url:'https://kevinrudd.com/media?format=rss',watchedPerson:'Kevin Rudd'},
  {name:'The Daily Aus',homepage:'https://webhooks.thedailyaus.com.au/',url:'https://feeds.megaphone.fm/DAH3715264617',media:'New'},
  {name:'Punters Politics',homepage:'https://www.youtube.com/@punterspolitics',url:'https://feeds.megaphone.fm/FLGCT5300732694',media:'New',showPageFallback:true},
  {name:'The Briefing',homepage:'https://play.listnr.com/podcast/the-briefing',url:'https://www.omnycontent.com/d/playlist/820f09cf-2ace-4180-a92d-aa4c0008f5fb/043e2cc8-6045-47cd-af36-ab98000641fa/16e65677-c110-4ef1-a534-ab980006a91f/podcast.rss',media:'New',showPageFallback:true},
  {name:'Betoota Talks',homepage:'https://www.betootaadvocate.com/betoota-podcast/',url:'https://www.omnycontent.com/d/playlist/d3d56d8d-11c9-411a-aade-af8f001be4a7/9f15e84a-d445-453a-8af2-af8f01765c36/5f80b78c-7adf-4b90-abed-af8f01765c4d/podcast.rss',media:'New'},
  {name:'Green Left',homepage:'https://www.greenleft.org.au/podcasts',url:'https://feed.podbean.com/greenleftonline/feed.xml',media:'New'},
  {name:'UNEMPLOYABLE',homepage:'https://podcasts.apple.com/au/podcast/unemployable/id1725825261',url:'https://anchor.fm/s/109fe29dc/podcast/rss',media:'New'},
  {name:'The Canberra Playbook',homepage:'https://podcasts.apple.com/au/podcast/politico-the-canberra-playbook/id6819366783',url:'https://feeds.megaphone.fm/POLL8341583703',media:'New'},
  {name:'Lamestream',homepage:'https://www.lamestream.com.au/tag/podcasts/',url:'https://www.lamestream.com.au/tag/podcasts/rss/'},
  {name:'The Moment with Myf Warhurst',homepage:'https://shows.acast.com/the-moment-with-myf-warhurst',url:'https://feeds.acast.com/public/shows/the-moment-with-myf-warhurst'},
  {name:'Democracy Sausage',homepage:'https://shows.acast.com/democracy-sausage',url:'https://feeds.acast.com/public/shows/democracy-sausage'}
];
const queries=['Australian politics independent','Australian housing podcast','Australian current affairs media','Australian politics Gen Z creators','Australian political commentary YouTube'];
const politicsFeed={name:'ABC News Politics',url:'https://www.abc.net.au/news/feed/104217372/rss.xml'};
const issue=/politic|electoral|government|parliament|minister|housing|renters?|council|regulation|public service|accountab|citizens?|complaint|cost of living|polic(?:y|ies)/i;
const bridge=/cross[\s-]?over|special collaborat|guest host|co[\s-]?host of|founder of|previous appearance|joins (?:us|the show).{0,80}podcast|from the .{2,45} podcast/i;

function allowedFeed(value) {
  try {
    const url=new URL(value);
    if (url.protocol!=='https:' || url.port || url.username || url.password || url.search || url.hash) return '';
    if (url.hostname==='feeds.acast.com' && /^\/public\/shows\/[a-z0-9][a-z0-9-]{1,120}\/?$/i.test(url.pathname)) return url.href;
    if (url.hostname==='rss.acast.com' && /^\/[a-z0-9][a-z0-9-]{1,120}\/?$/i.test(url.pathname)) return 'https://feeds.acast.com/public/shows'+url.pathname;
    if (url.hostname==='www.omnycontent.com' && /^\/d\/playlist\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/podcast\.rss$/i.test(url.pathname)) return url.href;
    if (url.hostname==='feeds.megaphone.fm' && /^\/[A-Z]{3,8}\d{6,14}$/.test(url.pathname)) return url.href;
    if (url.hostname==='feed.podbean.com' && /^\/[a-z0-9-]{2,80}\/feed\.xml$/i.test(url.pathname)) return url.href;
    if (url.hostname==='anchor.fm' && /^\/s\/[a-z0-9]{6,16}\/podcast\/rss$/i.test(url.pathname)) return url.href;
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
  const html=await readPublicArchive(response);
  if (!html.includes('class="media-item-container')) throw Error('PM archive layout changed');
  return archiveInterviews(html);
}

const recent=(rows,cutoff,limit)=>rows.filter(row=>row.date>=cutoff).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,limit);
const unique=(rows,key='url')=>[...new Map(rows.map(row=>[row[key],row])).values()];

async function fetchMinistry(fetcher) {
  const response=await fetcher(ministrySource,{redirect:'error',signal:AbortSignal.timeout(7000)});
  if (!response.ok) throw Error('Federal ministry list unavailable');
  const roster=readMinistry(await readPublicArchive(response));
  if (roster.length<30) throw Error('Federal ministry list layout changed');
  return roster;
}

export async function discoverMedia(previous={},now=new Date(),fetcher=fetch) {
  const date=zoneDate.format(now);
  const cutoff=zoneDate.format(+now-365*86400_000);
  const offset=Math.floor(+now/86400_000);
  const archiveRequest=Promise.allSettled([0,1].map(page=>readArchive(page,fetcher)));
  const rosterRequest=fetchMinistry(fetcher).catch(()=>null);
  const otherArchives=portfolios.slice(2);
  const checkedArchives=[...portfolios.slice(0,2),otherArchives[offset%otherArchives.length],
    otherArchives[(offset+1)%otherArchives.length]];
  const portfolioRequest=Promise.all(checkedArchives.map(portfolio=>scanPortfolio(portfolio,fetcher,1,45)));
  const politicsRequest=scan(politicsFeed,fetcher,35).catch(()=>null);
  const directory=await Promise.allSettled(queries.map(query=>findShows(query,fetcher)));
  const previouslySeen=new Map((previous.sources??[]).map(row=>[row.url,row]));
  const discovered=directory.flatMap((result,index)=>(result.value??[]).map(source=>({
    title:source.title,publisher:source.publisher,url:source.url,feed:allowedFeed(source.feed),
    query:queries[index],firstSeen:previouslySeen.get(source.url)?.firstSeen??date,lastSeen:date
  })));
  const sources=unique([...(previous.sources??[]),...discovered]).sort((a,b)=>b.lastSeen.localeCompare(a.lastSeen)).slice(0,48);
  const extra=sources.filter(source=>source.feed&&!primaryFeeds.some(feed=>feed.url===source.feed));
  const slice=extra.length ? offset%extra.length : 0;
  const rotating=unique([...extra.slice(slice),...extra.slice(0,slice)],'feed').slice(0,3)
    .map(show=>({name:show.title,homepage:show.url,url:show.feed}));
  const [insiders,breakfast,...otherFeeds]=interviewFeeds;
  const outletOffset=offset%otherFeeds.length;
  const watched=unique([insiders,breakfast,...primaryFeeds,
    ...[...otherFeeds.slice(outletOffset),...otherFeeds.slice(0,outletOffset)].slice(0,3),...rotating]);
  const [archive,feeds,roster,portfolioScans,news]=await Promise.all([archiveRequest,
    Promise.allSettled(watched.map(feed=>scan(feed,fetcher,16))),rosterRequest,portfolioRequest,politicsRequest]);
  const ministry=roster??previous.ministry??federalMinistry;
  const watch=indexWatch(ministry);
  const interviewLeads=feeds.flatMap((result,index)=>(result.value?.items??[]).flatMap(item=>{
    const day=zoneDate.format(item.date);
    if (day<cutoff||day>date) return [];
    const source=watched[index];
    const matches=source.watchedPerson
      ? (/\b(?:sat down with|interview|podcast|talked with|spoke with|talks to)\b/i.test(item.title+' '+item.description)
        ? [{name:source.watchedPerson,party:'Non-party watch'}] : [])
      : matchInterviewLeads(item,watch);
    return matches.map(({name,party})=>({person:name,party,date:day,title:item.title,outlet:source.name,
      media:source.media??(source.watchedPerson?'':'New'),url:item.url,
      ...(item.listingOnly?{episodeId:item.episodeId,listingOnly:true}:{})}));
  }));
  const crossovers=feeds.flatMap((result,index)=>(result.value?.items??[]).flatMap(item=>{
    const metadata=item.title+' '+item.description;
    if (item.listingOnly||watched[index].watchedPerson||watched[index].media==='Traditional'||!issue.test(metadata)||!bridge.test(metadata)) return [];
    return [{title:item.title,date:zoneDate.format(item.date),publisher:watched[index].name,url:item.url}];
  }));
  return {
    checkedAt:now.toISOString(), sources, ministry,
    ministryCheckedOn:roster?date:previous.ministryCheckedOn,
    interviews:recent(unique([...(previous.interviews??[]),...archive.flatMap(page=>page.value??[])])
      .map(row=>({...row,person:'Anthony Albanese',party:'Labor',role:'Prime Minister',media:/podcast/i.test(row.format)?'New':'Traditional'})),cutoff,90),
    portfolioAppearances:recent(unique([...(previous.portfolioAppearances??[]),...portfolioScans.flatMap(result=>result.rows)]
      .map(row=>({...row,id:row.person+' '+row.url})),'id')
      .filter(row=>row.date<=date),cutoff,100),
    interviewLeads:recent(unique([...(previous.interviewLeads??[]),...interviewLeads]
      .map(row=>({...row,id:row.person+' '+(row.episodeId??row.url)})),'id'),cutoff,180),
    headlines:recent(unique([...(previous.headlines??[]),...(news?.items??[]).map(row=>({date:zoneDate.format(row.date),title:row.title,url:row.url}))]),cutoff,80),
    crossovers:recent(unique([...(previous.crossovers??[]),...crossovers]),cutoff,90),
    coverage:[
      {label:'Prime Minister’s media archive',count:archive.filter(result=>result.status==='fulfilled').length,total:archive.length,unit:'archive pages'},
      {label:'Federal ministry list',count:ministry.length,unit:'office holders',available:Boolean(roster)},
      ...portfolioScans.map(result=>({label:(result.portfolio.label??result.portfolio.name)+' transcript archive',
        count:result.count,total:result.total,unit:'archive pages',available:result.count>0})),
      {label:politicsFeed.name,count:news?.items.length??0,unit:'dated headlines',available:Boolean(news)},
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
