const phase=item=>item.phase||'draft';
const byRecent=(a,b)=>b.updatedAt.localeCompare(a.updatedAt);

export function workspaceQueues(items,actorId,access,today){
  const open=items.filter(item=>item.status==='open');
  const solo=access.owner&&!access.helpers.length;
  const review=open.filter(item=>phase(item)==='review'&&access.review&&
    (solo||![item.authorId,item.submittedBy].includes(actorId))).sort(byRecent);
  const reviewIds=new Set(review.map(item=>item.id));
  const waitingReview=open.filter(item=>phase(item)==='review'&&!reviewIds.has(item.id)).sort(byRecent);
  const approved=open.filter(item=>phase(item)==='approved'&&access.write&&
    (!item.assigneeId||item.assigneeId===actorId)).sort(byRecent);
  const due=open.filter(item=>item.due&&item.due<=today&&
    (item.assigneeId===actorId||(!item.assigneeId&&access.owner))&&
    phase(item)!=='review'&&phase(item)!=='approved').sort((a,b)=>a.due.localeCompare(b.due));
  const decisionIds=new Set([...review,...approved,...due,...waitingReview].map(item=>item.id));
  const delegated=open.filter(item=>item.assigneeId&&item.assigneeId!==actorId&&!decisionIds.has(item.id)).sort(byRecent);
  const available=open.filter(item=>!item.assigneeId&&!decisionIds.has(item.id)).sort(byRecent);
  return {review,waitingReview,approved,due,delegated,available,decisions:[...review,...approved,...due].filter((item,index,all)=>
    all.findIndex(candidate=>candidate.id===item.id)===index)};
}
