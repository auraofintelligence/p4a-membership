import {getArea} from './media-areas.mjs';

// Editable wording only. It does not claim an answer, identify a recipient or send a message.
export function workspaceSeed({areaKey='',kind='follow-up',question=null}={}){
  const area=getArea(areaKey);
  if(!area&&!question)return null;
  const [sourceLabel,sourceUrl]=question?.question?.links?.[0]
    ? [question.question.links[0].label,question.question.links[0].url]
    : area?.sources?.[0]??['',''];
  const prompt=question?.title||area?.question||'';
  const subject=area?.title||question?.title||'public question';
  const source=sourceUrl?sourceLabel+'\n'+sourceUrl:'[Add an original public source and its date.]';
  const body=kind==='draft'
    ? 'Question we are following:\n'+prompt+'\n\nOriginal source to verify:\n'+source+
      '\n\nWhat is confirmed:\n[Add the exact fact, source date and link.]\n\nWhat people have asked:\n[Add only what they allowed you to share.]'+
      '\n\nWhat remains open:\n[Name the uncertainty.]\n\nNext public step:\n[Add the responsible person and a realistic follow-up.]'
    : 'Hello,\n\nI’m trying to find the right person to answer this question: '+prompt+
      '\n\nThe public source I’m starting with is:\n'+source+
      '\n\nCould you point me to the current record and the person responsible for the next decision? I would like to check the answer before sharing it. Thank you.';
  const reach=question?.reach||(['state','federal','international'].includes(areaKey)?'national':'local');
  return {title:(kind==='draft'?'Update on ':kind==='incoming'?'Incoming about ':'Ask about ')+subject,body,sourceUrl,sourceLabel,reach};
}
