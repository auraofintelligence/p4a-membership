const gormanSource = 'https://www.aph.gov.au/Senators_and_Members/Parliamentarian?MPID=74519&lang=en';
const thistlethwaiteSource = 'https://www.aph.gov.au/Senators_and_Members/Parliamentarian?MPID=182468';
const leighSource = 'https://www.aph.gov.au/Senators_and_Members/Parliamentarian?MPID=BU8';
const chisholmSource = 'https://www.aph.gov.au/Senators_and_Members/Parliamentarian?MPID=39801';
const wilsonSource = 'https://www.aph.gov.au/Senators_and_Members/Parliamentarian?MPID=265970&lang=en';
const hillSource = 'https://www.aph.gov.au/Senators_and_Members/Parliamentarian?MPID=86256';
const greenSource = 'https://ministers.dfat.gov.au/minister/nita-green/home';
const charltonSource = 'https://www.aph.gov.au/Senators_and_Members/Parliamentarian?MPID=I8M';

const gormanRole = 'Assistant Minister to the Prime Minister and for Employment and Workplace Relations';
const thistlethwaiteRole = 'Assistant Minister for Foreign Affairs and Trade';
const leighRole = 'Assistant Minister for Productivity, Competition, Charities and Treasury';
const chisholmRole = 'Assistant Minister for Resources, Regional Development, and Agriculture, Fisheries and Forestry';
const wilsonRole = 'Assistant Minister for Climate Change and Energy and for Emergency Management';
const hillRole = 'Assistant Minister for Citizenship, Customs and Multicultural Affairs';
const greenRole = 'Assistant Minister for Pacific Island Affairs, Tourism and Northern Australia';

export const assistantMinisters = [
  ['2026-11-24', 'Anthony Chisholm', chisholmRole, 'Federal', 'Traditional',
    'ABC Wide Bay Breakfast', 'David Dowsett', 'Domestic gas reservation and regional manufacturing',
    'https://www.minister.industry.gov.au/chisholm/media/interview-david-dowsett-abc-wide-bay-breakfast', chisholmSource, 'Labor'],
  ['2026-11-23', 'Patrick Gorman', gormanRole, 'Federal', 'Traditional',
    'ABC Afternoon Briefing', 'Patricia Karvelas', 'Employment forecasts, spending and the mid-year budget update',
    'https://ministers.pmc.gov.au/gorman/television-interview-abc-afternoon-briefing-10', gormanSource, 'Labor'],
  ['2026-11-23', 'Matt Thistlethwaite', thistlethwaiteRole, 'Federal', 'Traditional',
    'News24 First Edition', 'Alex Thomas', 'The COP31 outcome and gas reservation, in discussion with Zoe McKenzie',
    'https://ministers.dfat.gov.au/minister/matt-thistlethwaite/transcript/television-interview-news24-first-edition-0', thistlethwaiteSource, 'Labor'],
  ['2026-11-20', 'Matt Thistlethwaite', thistlethwaiteRole, 'Federal', 'Traditional',
    'News24 Newsday', 'Kieran Gilbert', 'Australia–China relations, an AFP investigation and the economy',
    'https://ministers.dfat.gov.au/minister/matt-thistlethwaite/transcript/television-interview-news24-newsday', thistlethwaiteSource, 'Labor'],
  ['2026-11-18', 'Andrew Leigh', leighRole, 'Federal', 'Traditional',
    'ABC Radio Brisbane', 'Steve Austin', 'Competition policy, offshoring and use of AI in the workplace',
    'https://www.andrewleigh.com/transcript_abc_radio_brisbane_18_november_2026', leighSource, 'Labor'],
  ['2026-11-18', 'Josh Wilson', wilsonRole, 'Federal', 'Traditional',
    'ABC South West WA Breakfast', 'Stan Shaw', 'Disaster resilience and coastal protection in the South West',
    'https://minister.dcceew.gov.au/wilson/transcripts/interview-stan-shaw-abc-breakfast-south-west-wa', wilsonSource, 'Labor'],
  ['2026-11-17', 'Nita Green', greenRole, 'Federal', 'Traditional',
    'ABC Queensland Southern Drive', 'Evan Wallace', 'Working holiday visas, regional tourism and cost of living',
    'https://ministers.dfat.gov.au/minister/nita-green/transcript/radio-interview-queensland-southern-drive', greenSource, 'Labor'],
  ['2026-11-04', 'Andrew Leigh', leighRole, 'Federal', 'Traditional',
    '2CC Canberra Drive', 'Leon Delaney', 'Inflation, interest rates and Commonwealth funding for the ACT',
    'https://www.andrewleigh.com/transcript_2cc_radio_canberra_4_november_2026', leighSource, 'Labor'],
  ['2026-10-14', 'Josh Wilson', wilsonRole, 'Federal', 'Traditional',
    'News24 Politics Now', 'Ashleigh Gillon', 'Climate disclosure rules and reporting supply-chain emissions',
    'https://minister.dcceew.gov.au/wilson/transcripts/interview-ash-gillon-news24-politics-now', wilsonSource, 'Labor'],
  ['2026-10-12', 'Nita Green', greenRole, 'Federal', 'Traditional',
    '4CA Cairns', 'Murray Jones', 'Disaster recovery funding, cost of living and cooperation with Fiji',
    'https://ministers.dfat.gov.au/minister/nita-green/transcript/radio-interview-murray-jones-4ca', greenSource, 'Labor'],
  ['2026-09-24', 'Anthony Chisholm', chisholmRole, 'Federal', 'Traditional',
    'ABC Capricornia Breakfast', 'Jeremy Jones', 'Regional workforce needs, working holiday visas and Pacific labour mobility',
    'https://minister.infrastructure.gov.au/chisholm/transcript/abc-capricornia-breakfast-jeremy-jones', chisholmSource, 'Labor'],
  ['2026-09-24', 'Andrew Charlton', 'Assistant Minister for Science, Technology and the Digital Economy', 'Federal', 'Traditional',
    'ABC News · That’s Business', 'Alan Kohler', 'AI governance, economic benefits and Australia’s role in shaping the technology',
    'https://www.youtube.com/watch?v=Mud7oGRr9BI', charltonSource, 'Labor'],
  ['2026-07-19', 'Julian Hill', hillRole, 'Federal', 'Traditional',
    'Neos Kosmos and Il Globo', 'Fotis Kapetopoulos and Marco Patavino', 'Citizenship, migration and multicultural Australia',
    'https://neoskosmos.com/en/2026/07/19/news/australia/the-centre-must-hold-julian-hill-on-multicultural-australia-migration-and-the-politics-of-division/', hillSource, 'Labor'],
  ['2026-05-14', 'Patrick Gorman', gormanRole, 'Federal', 'Traditional',
    'RTRFM On the Record', 'Beth Mackiewicz', 'Federal budget and renewable energy investment',
    'https://ministers.pmc.gov.au/gorman/radio-interview-rtrfm-record-beth-mackiewicz', gormanSource, 'Labor'],
  ['2026-04-21', 'Julian Hill', hillRole, 'Federal', 'Traditional',
    'SBS World News', 'Anna Henderson, Rayane Tamer and Naveen Razik', 'Humanitarian visas, family reunification and other visa categories',
    'https://www.sbs.com.au/news/podcast-episode/sbs-world-news-talks-to-assistant-minister-for-citizenship-julian-hill/4l5uk2jbx', hillSource, 'Labor'],
];
