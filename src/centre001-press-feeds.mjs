
const omny='https://www.omnycontent.com/d/playlist/';
export const interviewFeeds=[
  ['ABC Insiders','https://www.abc.net.au/feeds/8618000/podcast.xml'],
  ['ABC Radio National Breakfast','https://www.abc.net.au/feeds/2890360/podcast.xml'],
  ['2GB Drive',omny+'88b564ea-a9a6-4751-910a-a5d800019396/627698af-6f84-4e21-b888-abc300496f3a/e8c4d339-01d7-4985-9abc-abc3004ce986/podcast.rss'],
  ['2GB Breakfast',omny+'88b564ea-a9a6-4751-910a-a5d800019396/642954e3-8b20-4240-b2f6-a6d501829706/65b6999e-3a26-402f-900b-a6d6016391f3/podcast.rss'],
  ['4BC Mornings',omny+'88b564ea-a9a6-4751-910a-a5d800019396/87c0b3f3-354a-4ddb-9354-ac4800455d6a/31b2bd47-a4a6-45e1-8364-ac480085530d/podcast.rss'],
  ['Bogan Intelligentsia','https://feeds.transistor.fm/bogan-intelligentsia'],
  ['The Other Side','https://rss.buzzsprout.com/736937.rss'],
  ['2 Worlds Collide','https://feed.podbean.com/info44z2/feed.xml'],
  ['Politics with Michelle Grattan','https://feeds.captivate.fm/politics-with-michellegrattan/'],
  ['Straight Talk',omny+'2fb3740d-3436-44af-8cc0-a91900716aa5/1c4759f0-81fc-4f35-85d1-b305004fc1e8/573776d2-4dbd-4f2f-a825-b305004fc1ef/podcast.rss'],
  ['Serious Danger',omny+'1167fb74-5a4b-45cf-8e47-adde00712524/77db2317-8934-4cb8-9de8-adde007138a8/6b937445-0845-47b5-b63f-adde0071e8d0/podcast.rss']
].map(([name,url],index)=>({name,url,media:index<5?'Traditional':'New'}));

export const extraWatch=[
  ['Milton Dick','Non-party watch'],['Kevin Rudd','Non-party watch'],
  ['Angus Taylor','Liberal'],['Ted O’Brien','Liberal'],['Sussan Ley','Liberal'],['Jane Hume','Liberal'],
  ['Matt Canavan','Nationals'],['David Littleproud','Nationals'],['Kevin Hogan','Nationals'],
  ['David Crisafulli','Queensland LNP'],['Jarrod Bleijie','Queensland LNP'],
  ['Pauline Hanson','One Nation'],['Barnaby Joyce','One Nation'],['Leah Blyth','One Nation'],['David Farley','One Nation'],['Sean Bell','One Nation'],
  ['Gerard Rennick','People First'],['David Shoebridge','Greens'],['Steph Hodgins-May','Greens'],
  ['Ellen Sandell','Greens'],['Larissa Waters','Greens'],['Sarah Hanson-Young','Greens'],['Mehreen Faruqi','Greens']
].map(([name,party])=>({name,party}));

const parts=value=>value.toLowerCase().replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function matchInterviewLeads(item,watch){
  const title=' '+parts(item.title)+' ';
  const description=' '+parts(item.description).slice(0,1300)+' ';
  const names=new Set([...title.matchAll(watch.names)].map(match=>match[0]));
  for (const [,guest,joining] of description.matchAll(watch.guests)) names.add(guest??joining);
  return [...names].map(name=>watch.people.get(name));
}

export function indexWatch(ministry){
  const people=new Map([...ministry.map(person=>({...person,party:'Labor'})),...extraWatch]
    .map(person=>[parts(person.name),person]).filter(([key])=>key));
  const names=[...people.keys()].join('|');
  return {people,names:new RegExp('\\b(?:'+names+')\\b','g'),
    guests:new RegExp('\\b(?:with|interview|joined by|speaks to|talks to) ('+names+')\\b|\\b('+names+') joins\\b','g')};
}
