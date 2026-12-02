import { plain } from './centre001-research.mjs';

const treasury='https://ministers.treasury.gov.au/ministers/jim-chalmers-2022';
const foreign='https://www.foreignminister.gov.au/minister/penny-wong';
const industry='https://www.minister.industry.gov.au';
const women='https://ministers.pmc.gov.au/gallagher';
const finance='https://ministers.finance.gov.au/financeminister';
const climate='https://minister.dcceew.gov.au/bowen';
const trade='https://www.trademinister.gov.au/minister/don-farrell';
const defence='https://www.minister.defence.gov.au';
const dfatRow='<li><div class="views-field views-field-title">';
export const ministrySource='https://www.pm.gov.au/your-ministry';
export const portfolios=[
  {name:'Jim Chalmers',role:'Treasurer · Labor MP',base:treasury,archive:treasury+'/transcripts',
    path:'/ministers/jim-chalmers-2022/transcripts/',row:'<div class="views-row"',pages:2,backfill:20},
  {name:'Penny Wong',role:'Foreign Minister · Labor senator',base:foreign,archive:foreign+'/transcripts',
    path:'/minister/penny-wong/transcript/',row:dfatRow,pages:1,backfill:1},
  {name:'Don Farrell',role:'Minister for Trade and Tourism · Special Minister of State',base:trade,archive:trade+'/transcripts',
    path:'/minister/don-farrell/transcript/',row:dfatRow,pages:1,backfill:1},
  {name:'Chris Bowen',role:'Minister for Climate Change and Energy',base:climate,archive:climate+'/transcripts',
    path:'/bowen/transcripts/',row:'<div class="latest-media-releases__item views-row">',pages:2,backfill:14},
  ...[
    ['Tim Ayres','Minister for Industry and Innovation · Minister for Science','t-ayres',7],
    ['Andrew Charlton','Assistant Minister for Science, Technology and the Digital Economy','charlton',4],
    ['Madeleine King','Minister for Resources · Minister for Northern Australia','king',5]
  ].map(([name,role,slug,backfill])=>({name,role,base:industry+'/'+slug,archive:industry+'/'+slug+'/media?type=transcripts',
    path:'/'+slug+'/media/',row:'<div class="card-with-minister">',pages:1,backfill})),
  {name:'Katy Gallagher',role:'Minister for Women · Minister for Finance',base:women,archive:women,path:'/gallagher/',
    row:'<div class="publication-item h-100">',pages:1,backfill:1},
  {name:'Katy Gallagher',label:'Katy Gallagher · Finance',role:'Minister for Finance · Minister for Women',base:finance,
    archive:finance+'/transcripts?initials=KG',path:'/financeminister/transcript/',row:'<tr>',pages:1,backfill:4},
  {name:'Defence ministers',base:defence,archive:defence+'/transcripts',path:'/transcripts/',
    row:'<div class="col-lg-4 col-md-6 mb-2"><a href="/transcripts/',pages:2,backfill:16,parse:defenceInterviews}
];

const defenceRoles={
  'Richard Marles':'Deputy Prime Minister · Minister for Defence',
  'Pat Conroy':'Minister for Defence Industry · Minister for Pacific Island Affairs',
  'Matt Keogh':'Minister for Veterans’ Affairs · Minister for Defence Personnel',
  'Peter Khalil':'Assistant Minister for Defence',
  'Luke Gosling':'Special Envoy for Defence, Veterans’ Affairs and Northern Australia'
};

function defenceInterviews(html,portfolio){
  return html.split(portfolio.row).slice(1).flatMap(section=>{
    const path=section.match(/^(\d{4}-\d{2}-\d{2}\/[^"]+)"/)?.[1];
    const title=section.match(/<p class="h5 text-black">([^<]+)<\/p>/)?.[1]??'';
    const outlet=title.match(/^(?:Radio|Television|TV|Podcast|Online) Interview\s*[,–—:-]\s*(.+)/i)?.[1];
    const speakers=section.match(/<div class="col">([\s\S]*?)<\/div>/)?.[1]??'';
    if (!path||!outlet) return [];
    const topic=section.match(/<p>SUBJECTS:(?:&nbsp;)?([^\n<]+)/i)?.[1];
    return Object.entries(defenceRoles).filter(([person])=>speakers.includes(person)).map(([person,role])=>({
      date:path.slice(0,10),person,role,jurisdiction:'Federal',media:classifyOutlet(outlet),outlet,host:'',
      topic:topic?plain(topic).slice(0,320):'Interview transcript',url:portfolio.base+portfolio.path+path,
      roleSource:ministrySource,party:'Labor',kind:'official'
    }));
  });
}

function secureLink(value){
  try { const url=new URL(value); return url.protocol==='https:'&&!url.username&&!url.password ? url.href : ''; }
  catch { return ''; }
}

export async function readPublicArchive(response){
  const reader=response.body?.getReader();
  if (!reader) throw Error('Archive response unavailable');
  const decoder=new TextDecoder();
  let text='',bytes=0;
  try {
    for (;;) {
      const {value,done}=await reader.read();
      if (done) return text+decoder.decode();
      bytes+=value.byteLength;
      if (bytes>1_500_000) throw Error('Archive page too large');
      text+=decoder.decode(value,{stream:true});
    }
  } finally { await reader.cancel().catch(()=>{}); }
}

export function readMinistry(html){
  const names=new Set();
  return html.split('<div class="card h-100">').flatMap(card=>{
    const heading=card.match(/<h3 class="card-title">([\s\S]*?)<\/h3>/)?.[1];
    const offices=card.match(/<div class="card-text ministries">([\s\S]*?)<\/div>/)?.[1];
    if (!heading || !offices) return [];
    const name=plain(heading).replace(/^(?:Senator\s+)?(?:The\s+Hon\s+)?(?:Dr\s+)?/i,'').replace(/\s+(?:MP|KC)$/i,'');
    if (!name || names.has(name)) return [];
    names.add(name);
    const profile=secureLink(card.match(/class="bio-photo" href="([^"]+)"/)?.[1]);
    return [{name,offices:plain(offices),profile}];
  });
}

export function classifyOutlet(outlet){
  if (/\b(?:ABC|SBS|Sky|News\s?24|Guardian|A Current Affair|Today Show|Sunrise|Seven|Nine|Ten|BBC|CNN|CNBC|Bloomberg|Reuters|Inside Politics|Financial Review|The Australian|Triple M|Radio National|RN Breakfast|Insiders|AM Agenda|FIVEAA|Euronews|NDTV|Channel [0-9]+|[0-9]{1,2}\s?News|\d[A-Z]{2,3}|\d+FM|Broadcasting Corporation)\b/i.test(outlet)||/^Today$/i.test(outlet)) return 'Traditional';
  if (/\b(?:podcast|Politico|Crikey|Daily Aus|Democracy Sausage|Mamamia)\b/i.test(outlet)) return 'New';
  return '';
}

export function portfolioInterviews(html,portfolio,limit){
  return html.split(portfolio.row).slice(1,limit?limit+1:undefined).flatMap(section=>{
    const anchor=[...section.matchAll(/<a href="([^"]+)"[^>]*>([\s\S]{1,280}?)<\/a>/gi)].find(match=>match[1].startsWith(portfolio.path));
    const time=section.match(/<time datetime="(\d{4}-\d{2}-\d{2})/)?.[1];
    const written=Date.parse(section.match(/<div class="date">([^<]+)<\/div>/)?.[1]+' GMT');
    const date=time??(Number.isFinite(written)?new Date(written).toISOString().slice(0,10):'');
    if (!anchor||!date) return [];
    const title=plain(anchor[2]);
    if (!/^(?:(?:TV|Television|Radio|Podcast|Video|Online)\s+)?Interview\b/i.test(title)) return [];
    const host=title.match(/^(?:(?:TV|Television|Radio|Podcast|Video|Online)\s+)?Interview with ([^,]+),\s*(.+)$/i);
    const on=title.match(/^Interview on (.+?)(?: with (.+))?$/i);
    const outlet=(host?.[2]??on?.[1]??title.replace(/^(?:(?:TV|Television|Radio|Podcast|Video|Online)\s+)?Interview\s*[-–—:,]?\s*/i,'')).trim();
    if (!outlet) return [];
    const subjects=section.match(/field-content">\s*Subjects:\s*([\s\S]{0,1800}?)<\/div>/i)??
      section.match(/class="card-summary">([\s\S]{0,850}?)<\/div>/i)??section.match(/<strong>Topic\(s\):\s*([^<]+)<\/strong>/i);
    return [{date,person:portfolio.name,role:portfolio.role,jurisdiction:'Federal',media:classifyOutlet(outlet),
      outlet,host:host?.[1]??on?.[2]??'',topic:subjects?plain(subjects[1]).slice(0,320):'Interview transcript',url:new URL(anchor[1],portfolio.base).href,
      roleSource:portfolio.base,party:'Labor',kind:'official'}];
  });
}

export async function scanPortfolio(portfolio, fetcher=fetch, pages=portfolio.pages,limit){
  const results=await Promise.allSettled(Array.from({length:pages},async (_,page)=>{
    const url=new URL(portfolio.archive);
    if (page) url.searchParams.set('page',page);
    const response=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw Error(portfolio.name+' archive unavailable');
    const html=await readPublicArchive(response);
    if (!html.includes(portfolio.row)) throw Error(portfolio.name+' archive layout changed');
    return (portfolio.parse??portfolioInterviews)(html,portfolio,limit);
  }));
  return {portfolio,rows:results.flatMap(result=>result.value??[]),
    count:results.filter(result=>result.status==='fulfilled').length,total:pages};
}
