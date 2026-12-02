import { copyFile, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const sourceRoot = process.argv[2];
if (!sourceRoot) throw new Error('Supply the Redlands command centre source directory.');
const directories = {
  community: 'Community networks', 'digital-creators': 'Digital creators', independent: 'Independent media',
  music: 'Music', 'national-podcasts': 'National podcasts', organisations: 'Civic organisations',
  'print-online': 'Press and online', radio: 'Radio', unions: 'Unions', university: 'Universities', women: 'Women-focused media',
};
const rows = [];
for (const [file, category] of Object.entries(directories)) {
  const filename = path.join(sourceRoot, 'data', 'media-' + file + '.json');
  const records = JSON.parse((await readFile(filename, 'utf8')).replace(/^\uFEFF/, ''));
  for (const record of records) {
    if (!record.name || !record.website) continue;
    const url = new URL(record.website);
    if (url.protocol !== 'https:' || url.username || url.password) continue;
    const reach = file === 'national-podcasts' || /\bnational\b|^Australia\b/i.test(record.area || '') || record.tags?.includes('national') ? 'national' : 'local';
    let contactUrl = '';
    if (record.contactUrl) {
      try { const contact=new URL(record.contactUrl); if(contact.protocol==='https:' && !contact.username && !contact.password) contactUrl=contact.href; } catch {}
    }
    rows.push(['directory-'+file+'-'+record.id, reach, record.name, category, url.href, record.area || '',contactUrl]);
  }
}
if (new Set(rows.map(r=>r[0])).size !== rows.length) throw new Error('Duplicate directory keys.');
await writeFile(new URL('../public/centre001-directory.json', import.meta.url), JSON.stringify(rows));
console.log('Prepared '+rows.length+' public source listings for the private Worker.');

await copyFile(path.join(sourceRoot,'control-room','public','control.css'),new URL('../public/room001/redlands.css',import.meta.url));
