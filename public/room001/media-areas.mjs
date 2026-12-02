// Topic matches describe this monitor's source records. They are not audience estimates.
export const issueAreas=[
  {key:'homes',title:'Homes and cost of living',terms:'housing, rent, mortgage, inflation, cost of living',
    sources:[['National housing system report','https://nhsac.gov.au/reports-and-submissions/state-housing-system-2026']],
    pattern:/\b(?:housing|homes?|rent(?:al|ers?)?|mortgages?|inflation|cost.of.living|interest rates?|grocer(?:y|ies)|prices?)\b/i,
    question:'Which change would make housing and everyday costs easier here?',
    next:'Check the latest local price or rent evidence, ask people what they actually pay, and identify the responsible decision maker.'},
  {key:'jobs',title:'Jobs, skills and industry',terms:'jobs, wages, skills, industry, small business',
    sources:[['Jobs and Skills regional dashboards','https://www.jobsandskills.gov.au/data/employment-region-dashboards-and-profiles/monthly-labour-market-dashboards']],
    pattern:/\b(?:jobs?|employment|wages?|workplaces?|skills?|training|industr(?:y|ies)|small business|productivity)\b/i,
    question:'Which work or training opportunity is missing in this place?',
    next:'Find the current programme or employer evidence, then ask affected workers what would change their options.'},
  {key:'care',title:'Health, care and disability',terms:'health, care, NDIS, disability, mental health',
    sources:[['AIHW reports and data','https://www.aihw.gov.au/reports-data']],
    pattern:/\b(?:health|medicin(?:e|es)|hospitals?|aged care|ndis|disability|mental health|care services?)\b/i,
    question:'Where is access to care falling short, and who can fix it?',
    next:'Check the service rule or wait-time source, then ask the people affected what a workable improvement would be.'},
  {key:'youth',title:'Education and young people',terms:'education, schools, universities, youth, students',
    sources:[['ACARA national schooling report','https://acara.edu.au/reporting/national-report-on-schooling-in-australia']],
    pattern:/\b(?:education|schools?|teachers?|universit(?:y|ies)|tafe|students?|youth|young people)\b/i,
    question:'Which education decision is shaping young people’s choices?',
    next:'Locate the policy and its start date, then ask students and educators which effects are already visible.'},
  {key:'energy',title:'Climate, energy and environment',terms:'climate, energy, gas, renewables, environment',
    sources:[['AEMO electricity data dashboard','https://www.aemo.com.au/Energy-systems/Electricity/National-Electricity-Market-NEM/Data-NEM/Data-Dashboard-NEM']],
    pattern:/\b(?:climate|energy|gas supply|renewables?|emissions?|environment|water|conservation|solar)\b/i,
    question:'What does this energy or environment decision change locally?',
    next:'Check the official decision and timetable, then compare its promised effects with local bills or conditions.'},
  {key:'digital',title:'AI, platforms and digital safety',terms:'AI, online safety, digital, platforms, social media',
    sources:[['eSafety regulatory guidance','https://www.esafety.gov.au/industry/regulatory-guidance']],
    pattern:/\b(?:ai|artificial intelligence|online safety|digital|platforms?|social media|cyber|data centres?)\b/i,
    question:'Who benefits or bears the risk of this digital rule?',
    next:'Read the proposed or enacted rule, identify who must comply, and ask users what problem it solves for them.'},
  {key:'democracy',title:'Elections and public accountability',terms:'elections, parliament, council, accountability, donations',
    sources:[['Australian Parliament committees','https://www.aph.gov.au/Parliamentary_Business/Committees']],
    pattern:/\b(?:elections?|parliament|senate|councils?|candidates?|opposition|preferences?|accountab|donations?|integrity|inquiries?)\b/i,
    question:'Which public decision needs a clearer answer?',
    next:'Find the vote, decision or inquiry record, name the responsible office, and seek an answer that people can check.'},
  {key:'world',title:'Foreign affairs and defence',terms:'foreign affairs, defence, Pacific, China, treaties',
    sources:[['Australian treaties database','https://www.dfat.gov.au/international-relations/treaties/australian-treaties-database']],
    pattern:/\b(?:defence|foreign|treat(?:y|ies)|china|aukus|pacific|tariffs?|international|security)\b/i,
    question:'How does this international decision affect people here?',
    next:'Find the agreement or official statement, then identify concrete local effects and the next public milestone.'}
];

export const placeAreas=[
  {key:'local',title:'Local council and electorate',description:'Start with the place you know. Identify its council, electorate, community sources and responsible people.',
    sources:[['Redland council agendas and minutes','https://www.redland.qld.gov.au/About-Council/Council-meetings/Council-meeting-minutes-and-agendas']],
    question:'What is changing in my council area or electorate?',terms:'local council, electorate, community',
    next:'Name the place and the people affected; check the council or electoral source and one current local account.'},
  {key:'state',title:'State and territory',description:'Follow decisions made by state and territory offices, and how they reach local communities.',
    sources:[['Victorian 2026 election record','https://www.vec.vic.gov.au/2026-state-election']],
    question:'Which state or territory decision affects our place?',terms:'state government, territory, election',
    next:'Check the responsible parliament or department and the current decision, then ask who can explain the local effect.'},
  {key:'federal',title:'Federal',description:'Connect national office holders and parliamentary decisions to local questions.',
    sources:[['Find your federal electorate','https://electorate.aec.gov.au/Default.aspx']],
    question:'Which federal decision needs a local answer?',terms:'federal government, parliament, minister',
    next:'Identify the portfolio and official record, then check what it changes for the people in this place.'},
  {key:'international',title:'International',description:'Track cross-border decisions when they have an Australian public consequence.',
    sources:[['Australian treaties database','https://www.dfat.gov.au/international-relations/treaties/australian-treaties-database']],
    question:'Which international decision has a practical effect here?',terms:'international, treaty, trade',
    next:'Check the primary agreement or announcement and the Australian office responsible for implementation.'}
];

export const scopeOf=value=>/^local$/i.test(value||'')?'local':/^state\s*\/\s*territory$/i.test(value||'')?'state':
  /^federal$/i.test(value||'')?'federal':/^international$/i.test(value||'')?'international':'';
export const getArea=key=>issueAreas.find(item=>item.key===key)||placeAreas.find(item=>item.key===key)||null;
export const matchesIssue=(key,row)=>{
  const area=issueAreas.find(item=>item.key===key);
  return Boolean(area&&area.pattern.test([row.topic,row.title].filter(Boolean).join(' ')));
};
export function areaQuestion(key){
  const area=getArea(key);
  if(!area)return null;
  return {title:area.question,
    body:'Why this matters in our place:\n[Add what people have experienced.]\n\nStarting public source:\n'+
      area.sources.map(([label,url])=>label+'\n'+url).join('\n')+'\n\nWhat would count as a useful answer?\n[Describe a result people can verify.]',
    question:{topic:area.terms,days:90,watch:false,nextStep:area.next,
      decision:'Agree with the people involved before sharing their account or presenting a group position.',
      links:area.sources.map(([label,url])=>({label,url}))}};
}
