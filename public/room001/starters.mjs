// Suggestions are editable starting points. Incoming events and review decisions
// always require the user's own account of what happened.
export const starters = {
  question: { label:'Capture a question', kind:'research', title:'One question to investigate', body:'What do we want to find out?\nWhich public source could answer it?\nWhat would we do with the answer?' },
  verify: { label:'Check a source', kind:'research', title:'Check the public source', body:'Question to check:\nEvidence in the original source:\nWhat still needs confirming:' },
  contact: { label:'Find the right contact', kind:'follow-up', title:'Find the right person to speak with', body:'Hello, I’m looking for the best person to ask about [topic]. Could you point me to the right contact or public information page? Thank you.' },
  invitation: { label:'Invite a contribution', kind:'follow-up', title:'Invite a contribution', body:'Hello, we’re exploring [local question]. Would you be interested in sharing a public resource or a suggestion? A short reply would be welcome.' },
  media: { label:'Ask about submissions', kind:'follow-up', title:'Check the submission process', body:'Hello, does your team accept community story suggestions about [topic]? If so, what is the best channel and format to use?' },
  consultation: { label:'Check an inquiry', kind:'research', title:'Check how to participate', body:'Read the current official notice.\nWho can contribute?\nWhat is the closing date?\nWhich local evidence would be relevant?' },
  update: { label:'Write a project update', kind:'draft', title:'Project update', body:'What happened:\nWhy it matters locally:\nWhat people can do next:' },
  meeting: { label:'Draft a meeting invitation', kind:'draft', title:'Community meeting invitation', body:'Join us to discuss [question].\nWhen and where: [confirmed details].\nHow to take part: [contact or link].' },
  trial: { label:'Ask about a trial venue', kind:'follow-up', title:'Explore a small local trial', body:'Hello, I’m exploring a small community demonstration. Could you tell me who looks after venue bookings and accessibility? I’d like to understand what would work for your space before proposing dates.' },
  localEvidence: { label:'Bring a local question', kind:'research', title:'Connect a local question to a national inquiry', body:'What problem are people seeing locally?\nWhich inquiry or consultation covers it?\nCheck the official terms and closing date.\nWhich evidence could we share with permission?' },
  volunteer: { label:'Invite one volunteer', kind:'draft', title:'One volunteer task for a local project', body:'We could use a hand with [one specific task]. It should take about [estimate]. You can choose how much to take on. If interested, please contact [person or channel].' },
  handover: { label:'Prepare a handover', kind:'research', title:'Handover for a helper', body:'Outcome needed:\nSource to start from:\nWhat the helper may do:\nWhen to come back for a decision:' }
};
export const deskStarters = {
  overview:['question','contact','update'], sources:['verify','contact'], media:['media','verify'],
  national:['consultation','localEvidence'], outreach:['contact','trial','invitation'], content:['update','meeting','volunteer'],
  helpers:['handover','verify'], review:['update','contact']
};
