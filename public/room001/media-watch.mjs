
const ministry='https://www.pm.gov.au/your-ministry';
const speaker='https://www.ipu.org/news/press-releases/2026-10/milton-dick-elected-president-ipu';
const rudd='https://asiasociety.org/kevin-rudd';
const abc='https://www.abc.net.au/listen/programs/radionational-breakfast/';
const defence='https://www.minister.defence.gov.au/transcripts/';
const finance='https://ministers.finance.gov.au/financeminister/transcript/';
export const watchedAppearances=[
  ['2026-10-13','Milton Dick','Speaker of the House · President of the Inter-Parliamentary Union','Federal','Traditional','ABC Radio National Breakfast','Sally Sara','What the IPU presidency means for parliamentary cooperation',abc+'radio-national-breakfast-milton-dick/107258786',speaker,'Non-party watch'],
  ...[
    ['2026-09-14','New','Betoota Talks','Clancy Overell and Errol Parker','Homecoming interview on his time in politics and relationship with Xi Jinping','https://podcasts.apple.com/nz/podcast/kevin-rudds-homecoming-live-from-eumundi-writers-festival/id1350346878?i=1000789368641'],
    ['2026-11-11','New','Jan Růžička and Dan Vořechovský','Jan Růžička and Dan Vořechovský','Xi Jinping’s leadership, the Chinese economy and investment in AI','https://kevinrudd.com/media/xis-china-strong-or-fragile-ruzicka-amp-vorechovsky'],
    ['2026-11-10','Traditional','Neue Zürcher Zeitung','','China’s military posture, Taiwan and the West’s response','https://kevinrudd.com/media/china-geht-voran-wir-im-westen-bleiben-stehen-neue-zurcher-zeitung'],
    ['2026-11-02','New','The Rest Is Politics: Leading','Rory Stewart and Alastair Campbell','Xi’s approach to diplomacy, AI and Taiwan','https://kevinrudd.com/media/kevin-rudd-on-the-rest-is-politics'],
    ['2026-10-08','New','Asia Society India','C. Raja Mohan','US–China competition and the Indo-Pacific','https://www.youtube.com/watch?v=_h6xkre9eSk'],
    ['2026-10-01','Traditional','The Economist','','US–China competition in AI','https://www.youtube.com/watch?v=a4wrmRXyxlE'],
    ['2026-09-10','Traditional','ABC Insiders','David Speers','China, AI and climate','https://kevinrudd.com/media/kevin-rudd-on-china-ai-and-climate-abc-insiders-podcast'],
    ['2026-08-04','Traditional','ABC 7.30','Sarah Ferguson','US–China relations and diplomacy','https://kevinrudd.com/media/kevin-rudd-discusses-us-china-relations-on-abc-730']
  ].map(([date,media,outlet,host,topic,url])=>[date,'Kevin Rudd','Former Australian Prime Minister · Asia Society president and CEO','International',media,outlet,host,topic,url,rudd,'Non-party watch']),
  ...[
    ['2026-12-01','Katy Gallagher','Minister for Women, Finance, the Public Service and Government Services','ABC Radio National Breakfast','Sally Sara','Housing, tax reform and the mid-year budget update',finance+'2026/12/01/radio-interview-abc-rn'],
    ['2026-11-03','Katy Gallagher','Minister for Women and Finance','ABC AM','','Fiscal policy and government priorities',finance+'2026/11/03/radio-interview-abc-am'],
    ['2026-11-03','Katy Gallagher','Minister for Women and Finance','ABC Radio Canberra','','Federal and ACT issues',finance+'2026/11/03/radio-interview-abc-radio-canberra'],
    ['2026-11-26','Pat Conroy','Minister for Defence Industry and Pacific Island Affairs','ABC Radio National Breakfast','Sally Sara','Solomon Islands treaty, inflation and the apology to LGBTQIA+ ADF personnel',defence+'2026-11-26/radio-interview-abc-radio-national'],
    ['2026-11-26','Pat Conroy','Minister for Defence Industry and Pacific Island Affairs','ABC News Breakfast','Emma Rebellato','Solomon Islands treaty and the ADF apology',defence+'2026-11-26/television-interview-abc-news-breakfast'],
    ['2026-11-26','Malarndirri McCarthy','Minister for Indigenous Australians','Nine Today','','Federal politics and party defections','https://ministers.pmc.gov.au/mccarthy/television-interview-today-show-1'],
    ['2026-11-25','Tanya Plibersek','Minister for Social Services','News24','Laura Jayes','Social policy and federal politics','https://ministers.dss.gov.au/transcripts/19481'],
    ['2026-10-20','Tanya Plibersek','Minister for Social Services','ABC 7.30','Sarah Ferguson','Cross-party discussion with Andrew Hastie','https://ministers.dss.gov.au/transcripts/19451'],
    ['2026-09-17','Tanya Plibersek','Minister for Social Services','ABC Radio National Breakfast','Sally Sara','Income support and balancing support with safeguards','https://ministers.dss.gov.au/transcripts/19326'],
    ['2026-11-06','Sam Rae','Minister for Aged Care and Seniors','Nine Today','Sylvia Jeffreys','Joint interview with Matt Canavan','https://www.health.gov.au/ministers/the-hon-sam-rae-mp/media/tv-interview-with-minister-rae-today-show-6-november-2026'],
    ['2026-11-27','Anne Ruston','Liberal senator for South Australia','ABC Radio Adelaide','','Response to Leah Blyth changing party affiliation','https://www.abc.net.au/news/2026-11-27/federal-politics-live-blog-november-27/107431796']
  ].map(([date,person,role,outlet,host,topic,url])=>[date,person,role,'Federal','Traditional',outlet,host,topic,url,
    person==='Anne Ruston'?'https://www.aph.gov.au/Senator_Ruston':ministry,person==='Anne Ruston'?'Liberal':'Labor'])
];

export const addedCrossovers=[
  ['2026-10-20','The Briefing with Tom Ballard of Serious Danger','Podcast host visits another show','Ballard joined Sacha Barbour Gatt to discuss the Greens’ strategy and current allegations.','https://podcasts.apple.com/au/podcast/the-latest-on-the-helen-haines-attack-the-greens/id1507116817?i=1000797139843'],
  ['2026-09-21','Betoota Talks with Paul Barry','News and satire crossover','The former Media Watch host discussed his reporting on Whyalla with the Betoota team.','https://podcasts.apple.com/us/podcast/the-great-rort-of-whyalla-featuring-paul-barry/id1350346878?i=1000790824004'],
  ['2026-09-14','Betoota Talks with Kevin Rudd','Politics and satire crossover','Clancy Overell and Errol Parker hosted Rudd for a live Eumundi conversation about his life, politics and China.','https://podcasts.apple.com/nz/podcast/kevin-rudds-homecoming-live-from-eumundi-writers-festival/id1350346878?i=1000789368641'],
  ['2026-06-08','On It Off It with Konrad Benjamin of Punter’s Politics','Podcast host visits another show','Benjamin discussed the budget, One Nation and the media with Fergus Neal.','https://www.youtube.com/watch?v=BVSFEAwjPns'],
  ['2026-10-07','Punters Politics with Adam Morris from ReDriven','Public policy and specialist media','A motoring channel host and a politics podcast discuss vehicle policy and regulation.','https://podcasts.apple.com/za/podcast/the-car-spiracy-why-the-government-decides-what-car/id1750404106?i=1000793514883'],
  ['2026-07-14','Piers Morgan Uncensored with Karl Stefanovic','Reciprocal interviews','Stefanovic appeared on Morgan’s show after Morgan visited his. Follow the two accounts of reporting, free speech and Australian political reactions.','https://www.youtube.com/watch?v=qQAYjga2iPE','https://www.youtube.com/watch?v=Cl5ewOSCRjI'],
  ['2026-07-01','The Karl Stefanovic Show with Piers Morgan','Reciprocal interviews','The two hosts discussed political reporting, their own work and their decisions about who to interview.','https://www.youtube.com/watch?v=Cl5ewOSCRjI'],
  ['2026-06-22','Bogan Intelligentsia with Michael West','Independent media crossover','The founder of Michael West Media joined the podcast to discuss corporate power, lobbying and media accountability.','https://podcasts.apple.com/us/podcast/mwm-beats-bhp-michael-west-on-corporate-power-lobby/id1817304238?i=1000773666802'],
  ['2026-05-13','The Karl Stefanovic Show with Topher Field','Independent media crossover','The Topher Project host and Stefanovic discussed the changes in how Australians were voting. Field joins at about 49:47.','https://www.youtube.com/watch?v=U7tCW8qTZTM']
];

export const specialWatch=[
  {name:'Milton Dick',offices:'Speaker of the House · President of the Inter-Parliamentary Union',profile:speaker},
  {name:'Kevin Rudd',offices:'US–China relations · Asia Society president and CEO · Former Prime Minister',profile:rudd}
];
