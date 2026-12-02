const feeds = [
  { name: 'ABC News Politics', kind: 'Traditional media', homepage: 'https://www.abc.net.au/news/politics', url: 'https://www.abc.net.au/news/feed/104217372/rss.xml' },
  { name: 'Democracy Sausage', kind: 'Podcast', homepage: 'https://shows.acast.com/democracy-sausage', url: 'https://feeds.acast.com/public/shows/democracy-sausage' },
  { name: 'Hello Sport', kind: 'Crossover watch', homepage: 'https://shows.acast.com/hellosport', url: 'https://feeds.acast.com/public/shows/hellosport' }
];
const dayMs = 86400_000;
const brisbaneDay = new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Brisbane',year:'numeric',month:'2-digit',day:'2-digit'});
const entity = { amp: '&', quot: '"', apos: "'", gt: '>', lt: '<' };
export const plain = value => value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, ' ').replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt);/gi, (_, code) => {
    if (entity[code]) return entity[code];
    const point = code[1]?.toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return Number.isInteger(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : ' ';
  }).replace(/\s+/g, ' ').trim();
const readTag = (entry, tag) => plain(entry.match(new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+tag+'>', 'i'))?.[1] ?? '');
function https(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) if (key.startsWith('utm_')) url.searchParams.delete(key);
    return url.href.length <= 600 ? url.href : '';
  } catch { return ''; }
}
const normalise = text => text.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const matches = (entry, terms) => {
  const metadata = ' '+normalise(entry.title+' '+entry.description)+' ';
  return terms.some(term => metadata.includes(' '+term+' '));
};

export async function scan(source, fetcher, limit=100) {
  const response = await fetcher(source.url, { redirect:'error', signal:AbortSignal.timeout(7000) });
  if (!response.ok || !response.body) throw Error('Feed unavailable');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const items = [];
  let bytes = 0, buffer = '', complete = false;
  try {
    while (bytes < 700_000 && items.length < limit) {
      const { value, done } = await reader.read();
      if (done) { complete = true; break; }
      bytes += value.byteLength;
      buffer += decoder.decode(value, {stream:true});
      let end;
      while (items.length < limit && (end = buffer.indexOf('</item>')) >= 0) {
        const start = buffer.indexOf('<item');
        const entry = buffer.slice(start < 0 ? 0 : start, end);
        buffer = buffer.slice(end + 7);
        const title = readTag(entry, 'title').slice(0, 180);
        const link = https(readTag(entry, 'link'));
        const episodeId=readTag(entry,'guid');
        const url = link || (source.showPageFallback&&episodeId ? https(source.homepage) : '');
        const date = Date.parse(readTag(entry, 'pubDate'));
        if (title && url && Number.isFinite(date)) {
          items.push({ title, url, date, description: readTag(entry, 'description').slice(0, 2000), publisher: source.name, kind: source.kind,
            ...(!link?{episodeId,listingOnly:true}:{}) });
        }
      }
    }
  } finally { await reader.cancel().catch(() => {}); }
  if (!items.length) throw Error('No dated feed entries');
  return { items, complete };
}

export async function collectResearch(fetcher = fetch) {
  const results = await Promise.allSettled(feeds.map(feed => scan(feed, fetcher)));
  return {
    items: results.flatMap(result => result.value?.items ?? []),
    coverage: results.map((result, index) => {
      const {name,homepage} = feeds[index];
      if (result.status === 'rejected') return {name, homepage, status:'unavailable'};
      const entries = result.value.items;
      return { name, homepage, status:result.value.complete ? 'feed read' : 'recent feed entries read', count:entries.length,
        oldest:brisbaneDay.format(Math.min(...entries.map(item => item.date))) };
    })
  };
}

export function researchReport(collection, topic, days, now = new Date()) {
  const terms = topic.split(',').map(normalise).filter(Boolean);
  const unique = new Map();
  for (const item of collection.items) {
    if (item.date > +now || item.date < +now - days*dayMs || !matches(item, terms)) continue;
    unique.set(item.url, item);
  }
  const findings = [...unique.values()].sort((a,b)=>b.date-a.date).slice(0,8).map(item => ({
    title:item.title, url:item.url, publisher:item.publisher, kind:item.kind, day:brisbaneDay.format(item.date)
  }));
  return { topic, days, checkedAt:now.toISOString(), matches:unique.size, findings, coverage:collection.coverage };
}

export async function findShows(topic, fetcher = fetch) {
  const url = new URL('https://itunes.apple.com/search');
  url.search = new URLSearchParams({term:topic,country:'AU',media:'podcast',entity:'podcast',limit:'8'});
  const response = await fetcher(url, { redirect:'error', signal:AbortSignal.timeout(6500) });
  if (!response.ok) throw Error('Show directory unavailable');
  const data = await response.json();
  return (data.results ?? []).slice(0,8).flatMap(row => {
    const link = https(row.collectionViewUrl);
    return link && typeof row.collectionName === 'string' ? [{
      title:row.collectionName.slice(0,180), publisher:String(row.artistName ?? '').slice(0,100), url:link,
      ...(row.feedUrl ? { feed:https(row.feedUrl) } : {})
    }] : [];
  });
}

export async function refreshWatches(store, now = new Date(), fetcher = fetch) {
  const state = await store.read();
  const watch = (state.centre001Items ?? []).filter(item => item.status === 'open' && item.question?.watch);
  if (!watch.length) return;
  const lookup = await collectResearch(fetcher);
  // A watch report is a separate snapshot. Re-read before comparing revisions
  // so a human edit or a disabled watch never gets overwritten by a run in flight.
  const active = new Map(watch.map(item => [item.id, item.question]));
  for (let attempt = 0; attempt < 3; attempt++) {
    const latest = await store.read();
    const reports = {};
    for (const item of latest.centre001Items ?? []) {
      const original = active.get(item.id);
      if (!item.question?.watch || item.status !== 'open') continue;
      const prior = latest.centre001Reports?.[item.id];
      if (prior && Date.parse(prior.checkedAt) >= +now) { reports[item.id] = prior; continue; }
      if (original?.topic === item.question.topic && original.days === item.question.days) {
        reports[item.id] = researchReport(lookup, original.topic, original.days, now);
      } else if (prior?.topic === item.question.topic && prior.days === item.question.days) {
        reports[item.id] = prior;
      }
    }
    if (await store.compareAndSwap(latest.revision, {...latest, centre001Reports:reports, revision:latest.revision+1})) return;
  }
  throw Error('The workspace changed during the scheduled research run.');
}
