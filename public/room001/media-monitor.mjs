import baseline from './media-baseline.mjs';
import {actionIcon} from './question-research.mjs';
import {archiveAppearances} from './media-archive.mjs';
import {coalitionAppearances} from './media-coalition.mjs';
import {greensAppearances} from './media-greens.mjs';
import {federalMinistry,ministryAsOf} from './media-ministry.mjs';
import {oneNationAppearances} from './media-one-nation.mjs';
import {assistantMinisters} from './media-ministers-assistants.mjs';
import {communityMinisters} from './media-ministers-community.mjs';
import {serviceMinisters} from './media-ministers-services.mjs';
import {addedCrossovers,specialWatch,watchedAppearances} from './media-watch.mjs';
import {decemberWeek} from './media-week.mjs';
import {audienceEvidence,xyzSources} from './media-xyz.mjs';
import {issueAreas,placeAreas,matchesIssue,scopeOf} from './media-areas.mjs';

const zoneDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Brisbane',year:'numeric',month:'2-digit',day:'2-digit'});
const periods={30:'Month · 30 days',90:'Quarter · 90 days',365:'Year · 365 days'};
const windowStart=(date,days)=>new Date(Date.parse(date+'T00:00:00Z')-(days-1)*86400_000).toISOString().slice(0,10);
const parties=['Labor','Liberal','Nationals','Queensland LNP','Greens','One Nation','People First','Independent','Non-party watch'];
const rows=[...archiveAppearances,...baseline.appearances,...coalitionAppearances,...greensAppearances,...oneNationAppearances,
  ...assistantMinisters,...communityMinisters,...serviceMinisters,...watchedAppearances]
  .map(([date,person,role,jurisdiction,media,outlet,host,topic,url,roleSource,party])=>
    ({date,person,role,jurisdiction,media,outlet,host,topic,url,roleSource,party:party??parties.find(label=>role.includes(label))??
      (federalMinistry.some(member=>member.name===person)?'Labor':'')}));
const episodes=[...baseline.crossovers,...addedCrossovers].map(([date,title,type,note,url,related])=>({date,title,type,note,url,related}));
const tabs={week:'This week in politics',xyz:'XYZ media map',areas:'Topics and places',appearances:'Who spoke to whom',portfolios:'Federal portfolios',crossovers:'Podcast crossovers',
  discovery:'Discover sources',trails:'The next great conversation'};
const ministryUrl='https://www.pm.gov.au/your-ministry';
const responsibilitiesUrl='https://www.pmc.gov.au/resources/ministerial-offices-departments-state-and-guide-responsibilities-6-november-2026';
const avatarIndex=new Map([...federalMinistry,...specialWatch].map((person,index)=>[person.name,index]));
function avatarClass(name){
  const index=avatarIndex.get(name);
  if(index===undefined)return '';
  return ' atlas-'+(index<16?'a':index<32?'b':'c')+' slot'+(index<16?index:index<32?index-16:index-32);
}
const iconRules=[
  [/prime minister|cabinet secretary|special minister of state/i,'a',0],
  [/defence|pacific island affairs/i,'a',1],
  [/foreign affairs|international development|immigration|multicultural|citizenship/i,'a',2],
  [/treasurer|treasury|finance|financial services|productivity|competition/i,'a',3],
  [/public service|government services/i,'a',4],
  [/trade/i,'a',5],
  [/home affairs|cyber security/i,'a',6],
  [/health|aged care|disability|ndis|mental health|suicide prevention/i,'a',7],
  [/climate|energy/i,'a',8],
  [/infrastructure|transport|local government|cities/i,'a',9],
  [/employment|workplace|skills|training/i,'a',10],
  [/education|youth/i,'a',11],
  [/communications|arts/i,'b',0],
  [/social services|women|family violence|homelessness|housing/i,'b',1],
  [/resources/i,'b',2],
  [/agriculture|fisheries|forestry|regional development|territories|northern australia/i,'b',3],
  [/indigenous australians|indigenous health/i,'b',4],
  [/sport/i,'b',5],
  [/attorney.general|customs/i,'b',6],
  [/veterans/i,'b',7],
  [/small business/i,'b',8],
  [/industry|innovation|science|technology|digital economy/i,'b',9],
  [/environment|water/i,'b',10],
  [/tourism/i,'b',11]
];
function portfolioIcons(offices){
  const titles=offices.split(/, (?=(?:Assistant )?Minister|Treasurer|Attorney|Cabinet|Special|Leader)/i).slice(0,4);
  const seen=new Set();
  return titles.flatMap(title=>{
    const rule=iconRules.find(([pattern])=>pattern.test(title));
    if(!rule)return [];
    const key=rule[1]+rule[2];
    if(seen.has(key))return [];
    seen.add(key);
    return [{title,sheet:rule[1],index:rule[2]}];
  });
}
const areaIcon=(index,label,e)=>'<span class="area-character i'+index+'" role="img" aria-label="Illustrated '+e(label)+' character"></span>';
const personKey=value=>value.toLowerCase().replaceAll('’',"'").trim();
const samePerson=(row,person)=>personKey(row.person).split(' and ').includes(personKey(person));
const appearanceKey=row=>personKey(row.person)+' '+row.url;
const dateLabel=new Intl.DateTimeFormat('en-AU',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const labelDay=date=>dateLabel.format(Date.parse(date+'T00:00:00Z'));
const newest=(a,b)=>b.date.localeCompare(a.date);
const topics=[
  ['Economy and cost of living',/\b(?:budget|economy|inflation|housing|interest rates?|gas prices?|cost.of.living|tax)\b/i],
  ['Elections and parliament',/\b(?:election|parliament|senate|coalition|candidate|opposition|seats?)\b/i],
  ['Foreign affairs and defence',/\b(?:defence|foreign|treaty|china|aukus|pacific|tariffs?|indo.pacific)\b/i],
  ['Technology and safety',/\b(?:ai|online safety|digital|platforms?|social media|data centres?)\b/i]
];

function renderWeek({filter,external,e,verifiedAppearances,verifiedCrossovers,pending,report}){
  const start=windowStart(filter.asOf,7);
  const inWeek=row=>row.date>=start&&row.date<=filter.asOf;
  const appearances=verifiedAppearances.filter(inWeek).sort(newest);
  const crossovers=verifiedCrossovers.filter(inWeek);
  const leads=pending.filter(inWeek);
  const headlines=(report?.headlines??[]).filter(inWeek).sort(newest);
  const editorial=decemberWeek.asOf===filter.asOf?decemberWeek.stories:[];
  const headlineTopics=topics.map(([title,pattern])=>[title,headlines.filter(row=>pattern.test(row.title)).length]).filter(([,n])=>n>0);
  return '<h3>This week in politics</h3><p>'+e(labelDay(start))+' – '+e(labelDay(filter.asOf))+' · Brisbane dates</p>'+
    '<form id="monitor-filters" class="toolbar media-toolbar"><label class="field">Week ending<input type="date" name="asOf" value="'+
    e(filter.asOf)+'" required></label><button type="submit" class="button secondary">Show week</button></form>'+
    '<p><strong>'+appearances.length+' sourced appearances · '+crossovers.length+' sourced crossovers · '+leads.length+' interview leads to check</strong></p>'+
    (editorial.length?editorial.map(story=>'<article class="panel monitor-record"><time datetime="'+e(story.date)+'" class="eyebrow">'+e(labelDay(story.date))+
      '</time><h4>'+e(story.title)+'</h4><p>'+e(story.summary)+'</p><p><strong>Question to carry forward</strong> '+e(story.question)+
      '</p><p>'+story.links.map(([label,url])=>external(url,label)).join(' · ')+'</p></article>').join(''):
      '<p><a href="'+e(route(filter,{asOf:decemberWeek.asOf}))+'">Read the sourced 2 December briefing</a></p>')+
    (headlines.length?'<h4>Automatic headline roundup</h4><p>ABC Politics feed · '+headlines.length+' stories in this window'+
      (headlineTopics.length?' · '+headlineTopics.map(([title,n])=>e(title)+' '+n).join(' · '):'')+'</p><ul class="research-results">'+
      headlines.slice(0,10).map(row=>'<li>'+e(labelDay(row.date))+' · '+external(row.url,row.title)+'</li>').join('')+'</ul>':'')+
    (appearances.length?'<details><summary>Interviews behind the numbers</summary><ul class="research-results">'+
      appearances.map(row=>'<li>'+e(labelDay(row.date))+' · '+e(row.person)+' · '+external(row.url,row.outlet)+'</li>').join('')+'</ul></details>':'');
}

function trailKey(trail){return trail.title.toLowerCase().replaceAll(' ','-');}
const params=()=>{
  const data=new URLSearchParams(location.hash.split('?')[1]);
  const date=data.get('asof');
  const page=Math.max(1,Number.parseInt(data.get('page'),10)||1);
  const asOf=date && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) ? date : zoneDate.format(new Date());
  return {asOf,period:Object.hasOwn(periods,data.get('period'))?data.get('period'):'30',
    tab:Object.hasOwn(tabs,data.get('tab'))?data.get('tab'):'xyz',media:data.get('media')??'',
    text:data.get('q')??'',party:data.get('party')??'',person:data.get('person')??'',
    area:data.get('area')??'',scope:data.get('scope')??'',page};
};
function route(current,updates) {
  const next={...current,page:1,...updates};
  return '#media-monitor?'+new URLSearchParams({tab:next.tab,period:next.period,asof:next.asOf,
    ...Object.fromEntries(Object.entries({media:next.media,q:next.text,party:next.party,person:next.person,
      area:next.area,scope:next.scope,page:next.page===1?'':next.page}).filter(([,value])=>value))});
}

export function renderMediaMonitor(container,{e,report,items,write,refresh}) {
  report ??= baseline.discovery;
  const filter=params();
  const external=(url,label)=>'<a href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(label)+' ↗</a>';
  const between=date=>date>=windowStart(filter.asOf,Number(filter.period)) && date<=filter.asOf;
  const search=filter.text.toLowerCase().trim();
  const includes=values=>values.join(' ').toLowerCase().includes(search);
  const reviewed=(items??[]).flatMap(item=>(item.history??[]).flatMap(event=>
    event.evidence ? [{...event.evidence,note:event.note}] : []));
  const verifiedAppearances=[...new Map([...(report?.portfolioAppearances??[]),...rows].map(row=>[appearanceKey(row),row])).values()];
  const verifiedCrossovers=[...episodes];
  for (const record of reviewed) {
    if (record.type==='Appearance' && !verifiedAppearances.some(row=>row.url===record.url&&row.person.toLowerCase()===record.person.toLowerCase())) {
      verifiedAppearances.push({...record,date:record.day,outlet:record.programme,topic:record.note});
    }
    if (record.type==='Crossover' && !verifiedCrossovers.some(row=>row.url===record.url)) {
      verifiedCrossovers.push({...record,date:record.day,title:record.programme});
    }
  }
  const verifiedKeys=new Set(verifiedAppearances.map(appearanceKey));
  const pending=[...(report?.interviewLeads??[]),...(report?.interviews??[]).map(row=>({
    ...row,person:row.person??'Anthony Albanese',party:row.party??'Labor',media:row.media??(/podcast/i.test(row.format)?'New':'Traditional')
  }))].filter(row=>!verifiedKeys.has(appearanceKey(row))).sort(newest);
  const hasReview=report && report.checkedAt;
  const sourceReport=(report?.coverage??[]).map(row=>'<li>'+e(row.label)+' · '+e(row.count)+(row.total?' / '+e(row.total):'')+' '+e(row.unit)+(row.available===false?' · unavailable':'')+'</li>').join('');
  const status=hasReview?'Last discovery run '+zoneDate.format(new Date(report.checkedAt)):'December baseline available.';
  const options=Object.entries(periods).map(([value,label])=>'<option value="'+value+'" '+(filter.period===value?'selected':'')+'>'+label+'</option>').join('');
  const nav=Object.entries(tabs).map(([tab,name])=>'<a class="button secondary" href="'+e(route(filter,{tab,media:'',text:'',party:'',person:'',area:'',scope:'',
    ...(tab==='areas'?{period:'365'}:{})}))+'" '+(filter.tab===tab?'aria-current="page"':'')+'>'+name+'</a>').join('');
  const choices=(values,selected)=>values.map(([value,label])=>'<option value="'+e(value)+'" '+(value===selected?'selected':'')+'>'+e(label)+'</option>').join('');
  const filters=['appearances','crossovers','portfolios','xyz','areas'].includes(filter.tab)?
    '<div class="actions monitor-tabs" aria-label="Lookback window">'+Object.entries(periods).map(([period,label])=>
      '<a class="button secondary" href="'+e(route(filter,{period}))+'" '+(filter.period===period?'aria-current="page"':'')+'>'+e(label.split(' · ')[0])+'</a>').join('')+
    '</div><details class="monitor-filters"><summary>'+ (filter.tab==='portfolios'?'Change date or find a portfolio':
      filter.tab==='xyz'?'Change date or find a channel':filter.tab==='areas'?'Change date or search window':'Change date, party, place, topic or media')+'</summary>'+
    '<form id="monitor-filters" class="toolbar media-toolbar"><label class="field">Window<select name="period">'+options+'</select></label>'+
    '<label class="field">As at<input type="date" name="asOf" value="'+e(filter.asOf)+'" required></label>'+
    (filter.tab==='appearances'?'<label class="field">Party or watch list<select name="party">'+choices([['','All parties and watch items'],...parties.map(p=>[p,p])],filter.party)+'</select></label>'+
      '<label class="field">Media<select name="media">'+choices([['','All media'],['Traditional','Traditional'],['New','New media']],filter.media)+'</select></label>'+
      '<label class="field">Place level<select name="scope">'+choices([['','All levels'],...placeAreas.map(area=>[area.key,area.title])],filter.scope)+'</select></label>'+
      '<label class="field">Topic<select name="area">'+choices([['','All topics'],...issueAreas.map(area=>[area.key,area.title])],filter.area)+'</select></label>':'')+
    (filter.tab==='areas'?'':'<label class="field">'+(filter.tab==='portfolios'?'Find a name or portfolio':
      filter.tab==='xyz'?'Find a channel, person or platform':'Search names, programmes or topics')+
    '<input type="search" name="text" value="'+e(filter.text)+'"></label>')+'<button class="button secondary" type="submit">Apply filters</button></form></details>':'';

  const fits=row=>between(row.date)&&(!filter.party||filter.party===row.party)&&(!filter.person||samePerson(row,filter.person))&&
    (!filter.media||filter.media===row.media)&&(!filter.scope||scopeOf(row.jurisdiction)===filter.scope)&&
    (!filter.area||matchesIssue(filter.area,row))&&includes([row.person,row.role,row.outlet,row.host,row.topic,row.title,row.party,row.jurisdiction]);
  const appearanceCard=row=>'<article class="panel monitor-record"><div><span class="eyebrow">'+
    e([row.date,row.media==='New'?'New media':row.media,row.party,row.jurisdiction].filter(Boolean).join(' · '))+'</span>'+
    '<h3>'+e(row.person)+' <span class="meta">with</span> '+e(row.outlet)+'</h3><p>'+e(row.role)+(row.host?' · Host '+e(row.host):'')+'</p><p>'+e(row.topic)+'</p></div>'+
    '<div>'+external(row.url,'Interview evidence')+(row.roleSource?' · '+external(row.roleSource,'Role source'):'')+'</div></article>';

  let content='';
  if (filter.tab==='xyz'){
    const newAppearances=verifiedAppearances.filter(row=>between(row.date)&&row.media==='New').sort(newest);
    const newCrossovers=verifiedCrossovers.filter(row=>between(row.date)).sort(newest);
    const map=xyzSources.filter(source=>includes([source.name,source.people,source.where,source.focus]));
    content='<h3>Where people watch and listen</h3><p>Starting map for Australian younger news audiences, news brands and the creator-led shows crossing into politics. '+
      'The <a href="https://reutersinstitute.politics.ox.ac.uk/news-creators-influencers/2025/australia" target="_blank" rel="noopener noreferrer">Reuters Institute audience study</a> names Jordan Shanks, Michael West and Punters Politics, and identifies sport, comedy and lifestyle shows that hosted politicians. '+
      'It also finds substantial attention on international personalities. Use the publisher links to inspect the actual channel and its current audience.</p>'+
      '<p><strong>'+map.length+' channels to inspect · '+newAppearances.length+' sourced new-media appearances · '+
      newCrossovers.length+' crossovers in this window</strong></p>'+
      '<div class="monitor-grid">'+map.map(source=>'<article class="panel monitor-record"><span class="eyebrow">'+e(source.where)+
        '</span><h4>'+e(source.name)+'</h4><p>'+e(source.people)+'</p><p>'+e(source.focus)+'</p>'+
        '<p>'+external(source.url,'Open channel')+' · <a href="'+e(route(filter,{tab:'appearances',media:'New',text:source.name,party:''}))+
        '">Recorded interviews</a></p></article>').join('')+'</div>'+
      '<details class="monitor-filters"><summary>Why follow these platforms?</summary>'+
      '<div class="monitor-grid">'+audienceEvidence.map(row=>'<div class="panel"><p>'+e(row.claim)+'</p>'+external(row.url,'Research source')+'</div>').join('')+'</div></details>'+
      '<h3>Recent new-media interviews</h3><p><a href="'+e(route(filter,{tab:'appearances',media:'New',text:'',party:''}))+
      '">Browse all '+newAppearances.length+' sourced appearances</a></p>'+
      newAppearances.slice(0,8).map(appearanceCard).join('')+
      '<h3>Podcast and creator crossovers</h3><p><a href="'+e(route(filter,{tab:'crossovers',text:''}))+
      '">Browse all '+newCrossovers.length+' sourced crossovers</a></p>'+
      newCrossovers.slice(0,6).map(row=>'<article class="panel monitor-record"><span class="eyebrow">'+e(row.date)+
        '</span><h4>'+e(row.title)+'</h4><p>'+e(row.note)+'</p>'+external(row.url,'Episode evidence')+'</article>').join('');
  } else if (filter.tab==='areas'){
    const dated=verifiedAppearances.filter(row=>between(row.date));
    const areaCard=(area,index,records,kind)=>'<article class="panel monitor-record area-record">'+
      '<div class="area-heading">'+areaIcon(index,area.title,e)+'<div><span class="eyebrow">'+e(kind)+'</span><h3>'+e(area.title)+'</h3></div></div>'+
      '<p><strong>'+records.length+' sourced '+(records.length===1?'appearance':'appearances')+'</strong> · '+
      records.filter(row=>row.media==='New').length+' in new media</p>'+
      '<p>'+e(area.description??area.question)+'</p>'+
      '<p>Starting public source · '+area.sources.map(([label,url])=>external(url,label)).join(' · ')+'</p>'+
      (records.length?'<details><summary>Recent source trail</summary><ul class="research-results">'+
        records.sort(newest).slice(0,3).map(row=>'<li>'+e(row.date)+' · '+e(row.person)+' · '+external(row.url,row.outlet)+'</li>').join('')+'</ul></details>':'')+
      '<div class="actions"><a class="button secondary" href="'+e(route(filter,{tab:'appearances',area:kind==='Topic'?area.key:'',
        scope:kind==='Place'?area.key:'',media:'',text:'',party:'',person:''}))+'">Explore evidence</a>'+
      (write?'<a class="button secondary" href="#questions?area='+e(area.key)+'">Start a question</a>'+
        '<a class="button secondary" href="#outreach?area='+e(area.key)+'">Prepare outreach</a>'+
        '<a class="button secondary" href="#content?area='+e(area.key)+'">Draft an update</a>'+
        '<a class="button secondary" href="#conversations?area='+e(area.key)+'&amp;new=1">Log incoming contact</a>':'')+'</div></article>';
    content='<h3>Topics and places</h3><p>Trace a public issue from an original appearance to a question your circle can investigate. '+
      'These counts describe records in this monitor during the selected window. A record can appear under several topics; the counts do not estimate audience reach.</p>'+
      '<p><strong>'+dated.length+' sourced appearances · '+dated.filter(row=>row.media==='New').length+' in new media</strong></p>'+
      '<h4>Topics</h4><div class="monitor-grid">'+issueAreas.map((area,index)=>areaCard(area,index,
        dated.filter(row=>matchesIssue(area.key,row)),'Topic')).join('')+'</div>'+
      '<h4>Places and decision levels</h4><div class="monitor-grid">'+placeAreas.map((area,index)=>areaCard(area,index+8,
        dated.filter(row=>scopeOf(row.jurisdiction)===area.key),'Place')).join('')+'</div>'+
      '<p class="small">Place levels follow the jurisdiction attached to each appearance. Local coverage is still thin; use the question starter to add a named council or electorate and a current primary source.</p>';
  } else if (filter.tab==='appearances'){
    const verified=verifiedAppearances.filter(fits).sort(newest);
    const pageSize=24;
    const pages=Math.max(1,Math.ceil(verified.length/pageSize));
    const page=Math.min(pages,filter.page);
    const jump=(label,target)=>'<a class="button secondary" href="'+e(route(filter,{page:target}))+'">'+label+'</a>';
    const outletCounts=new Set(verified.map(row=>row.outlet));
    const leads=pending.filter(fits);
    const partyNav=['',...parties].map(p=>'<a class="button secondary" href="'+e(route(filter,{party:p,person:''}))+'" '+
      (filter.party===p&&!filter.person?'aria-current="page"':'')+'>'+e(p||'All parties')+'</a>').join('');
    content='<div class="actions monitor-tabs" aria-label="Filter by party">'+partyNav+'</div>'+
      (filter.person?'<p><strong>'+e(filter.person)+'</strong> · <a href="'+e(route(filter,{person:''}))+'">Clear person filter</a></p>':'')+
      (filter.area||filter.scope?'<p><strong>'+e(issueAreas.find(area=>area.key===filter.area)?.title||
        placeAreas.find(area=>area.key===filter.scope)?.title||'Area')+'</strong> · <a href="'+e(route(filter,{area:'',scope:''}))+'">Clear area filter</a></p>':'')+
      '<p><strong>'+verified.length+' sourced appearances · '+outletCounts.size+' programme or outlet labels</strong></p>'+
      (verified.slice((page-1)*pageSize,page*pageSize).map(appearanceCard).join('')||'<p>No sourced appearances in this window and filter.</p>')+
      (pages>1?'<nav class="actions" aria-label="Appearances pages">'+(page>1?jump('Previous page',page-1):'')+
        '<p>Page '+page+' of '+pages+'</p>'+(page<pages?jump('Next page',page+1):'')+'</nav>':'')+
      (leads.length?'<details><summary>'+leads.length+' interview leads to check</summary><p>Confirm the guest, source and role before recording an appearance.</p><ul class="research-results">'+
        leads.map(row=>'<li>'+e(row.date)+' · '+e(row.person)+' · '+external(row.url,row.title)+
          (row.listingOnly?' · show page, find the named episode':'')+' · '+e(row.outlet)+'</li>').join('')+'</ul></details>':'');
  } else if(filter.tab==='portfolios'){
    const hasCurrent=report?.ministry?.length&&report.ministryCheckedOn&&report.ministryCheckedOn<=filter.asOf&&report.ministryCheckedOn>=ministryAsOf;
    const ministry=hasCurrent?report.ministry:federalMinistry;
    const dated=verifiedAppearances.filter(row=>between(row.date));
    const leads=pending.filter(row=>between(row.date));
    const card=({name,offices,profile})=>{
      const count=dated.filter(row=>samePerson(row,name)).length;
      const leadCount=leads.filter(row=>samePerson(row,name)).length;
      const visual='<div class="office-visual"><span class="office-portrait'+avatarClass(name)+'" role="img" aria-label="Illustrated portrait of '+
        e(name)+'">'+e(name.split(' ').map(part=>part[0]).join('').slice(0,3))+'</span>'+
        '<span class="portfolio-sprites">'+portfolioIcons(offices).map(({title,sheet,index})=>
          '<span class="portfolio-sprite '+sheet+' i'+index+'" title="'+e(title)+'" role="img" aria-label="'+e(title)+'"></span>').join('')+'</span></div>';
      return '<article class="panel monitor-record">'+visual+'<h3>'+e(name)+'</h3><p>'+e(offices)+'</p><p>'+
        (count?count+' sourced '+(count===1?'appearance':'appearances'):'No sourced appearances in this window')+
        (leadCount?' · '+leadCount+' to review':'')+'</p><div class="actions"><a class="button secondary" href="'+
        e(route(filter,{tab:'appearances',person:name,text:'',media:'',party:''}))+'">View appearances</a>'+
        (profile?external(profile,'Role source'):'')+'</div></article>';
    };
    content='<h3>Federal ministry</h3><p>'+ministry.length+' office holders · Roster checked '+e(labelDay(hasCurrent?report.ministryCheckedOn:ministryAsOf))+
      ' · '+external(ministryUrl,'Official roster')+' · '+external(responsibilitiesUrl,'November 2026 portfolio responsibilities')+'</p>'+
      '<p><strong>'+ministry.filter(({name})=>dated.some(row=>samePerson(row,name))).length+' of '+ministry.length+
      ' office holders have sourced appearances in this window.</strong></p><div class="monitor-grid">'+
      ministry.filter(row=>includes([row.name,row.offices])).map(card).join('')+'</div>'+
      '<h3>Parliament and US–China watch</h3><div class="monitor-grid">'+specialWatch.filter(row=>includes([row.name,row.offices])).map(card).join('')+'</div>';
  } else if(filter.tab==='week'){
    content=renderWeek({filter,external,e,verifiedAppearances,verifiedCrossovers,pending,report});
  } else if(filter.tab==='crossovers'){
    const checked=verifiedCrossovers.filter(row=>between(row.date)&&includes([row.title,row.type,row.note]))
      .sort((left,right)=>right.date.localeCompare(left.date));
    const known=new Set(verifiedCrossovers.map(row=>row.url));
    const leads=(report?.crossovers??[]).filter(row=>between(row.date)&&!known.has(row.url)&&includes([row.title,row.publisher]));
    content='<p><strong>'+checked.length+' sourced crossovers · '+leads.length+' leads to check</strong></p>'+
      checked.map(row=>'<article class="panel monitor-record"><span class="eyebrow">'+e(row.date)+' · '+e(row.type)+'</span><h3>'+e(row.title)+'</h3><p>'+e(row.note)+'</p><p>'+
        external(row.url,'Episode evidence')+(row.related?' · '+external(row.related,'Earlier conversation'):'')+'</p></article>').join('')+
      (leads.length?'<h3>Episodes to check</h3><p>Episode descriptions point to a possible crossover and a public issue. Check who joined and what they discussed.</p><ul class="research-results">'+
        leads.map(row=>'<li>'+e(row.date)+' · '+external(row.url,row.title)+' · '+e(row.publisher)+'</li>').join('')+'</ul>':'');
  } else if(filter.tab==='discovery') {
    const sources=report?.sources??[];
    content='<p>Daily discovery searches for Australian politics, housing and current-affairs podcasts. The monitor samples eligible public feeds and looks for guests or collaborations that connect to public issues.</p>'+
      (sources.length?'<ul class="research-results">'+sources.map(row=>'<li>'+external(row.url,row.title)+' · '+e(row.publisher)+
        '<p>First found '+e(row.firstSeen)+' · '+e(row.query)+(row.feed?' · Eligible for rotating checks':' · Check episodes on the show page')+'</p></li>').join('')+'</ul>':'<p>Refresh discovery to find the first set of shows.</p>');
  } else {
    content='<p>Follow a question through several shows or sources. Record what each person contributed, carry unresolved points forward and link back to corrections.</p>'+
      baseline.trails.map(trail=>'<article class="panel monitor-record"><h3>'+e(trail.title)+'</h3><p><strong>'+e(trail.question)+'</strong></p><p>'+e(trail.path)+'</p><ol class="research-results">'+
        trail.links.map(([label,url])=>'<li>'+external(url,label)+'</li>').join('')+'</ol><p>'+e(trail.result)+'</p>'+
        '<div class="actions">'+(write?'<a class="button secondary" href="#questions?trail='+e(trailKey(trail))+'">'+actionIcon('question')+'Continue in Questions</a>':'')+
        '<button class="button secondary" type="button" data-download-trail="'+e(trailKey(trail))+'">Download source trail</button></div></article>').join('');
  }
  const monitoring='<div class="panel monitor-status"><p>'+e(status)+' · Daily refresh at 6:30 am Brisbane time</p>'+(refresh?'<button class="button secondary" type="button" id="monitor-refresh">'+actionIcon('report')+'Refresh discovery</button>':'')+
    '<p id="monitor-message" role="status"></p>'+(sourceReport?'<details><summary>Automatic source coverage</summary><ul>'+sourceReport+'</ul></details>':'')+'</div>';
  container.innerHTML='<div class="content"><h2>'+actionIcon('search')+' Media monitor</h2><p>Research baseline · '+e(baseline.asOf)+' · Australia</p>'+
    '<div class="actions monitor-tabs monitor-main-tabs" aria-label="Monitor sections">'+nav+'</div>'+filters+
    (filter.tab==='discovery'?monitoring+content:content+monitoring)+'</div>';
  const sectionNav=container.querySelector('.monitor-main-tabs');
  const selectedSection=sectionNav?.querySelector('[aria-current="page"]');
  if(selectedSection&&sectionNav.scrollWidth>sectionNav.clientWidth)
    sectionNav.scrollLeft=selectedSection.offsetLeft-sectionNav.offsetLeft-16;
  const form=container.querySelector('#monitor-filters');
  if (form) form.onsubmit=event=>{event.preventDefault();location.hash=route(filter,Object.fromEntries(new FormData(form)));};
  const button=container.querySelector('#monitor-refresh');
  if (button) button.onclick=refresh;
  for (const button of container.querySelectorAll('[data-download-trail]')) button.onclick=()=>{
    const key=button.dataset.downloadTrail;
    const trail=baseline.trails.find(candidate=>trailKey(candidate)===key);
    const data={id:'p4a-next-great-conversation/'+key,asOf:baseline.asOf,title:trail.title,question:trail.question,
      context:trail.path,nextStep:trail.result,sources:trail.links.map(([title,url])=>({title,url}))};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const anchor=document.createElement('a');
    anchor.href=url;
    anchor.download=key+'.json';
    anchor.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
}
