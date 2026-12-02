import { AppError, executeCommand, normaliseState, publicProjection, gamifyProjection } from './domain.mjs';
import { authorisedDomainActor, accessOverview, changeAccess, centre001Access } from './scoped-access.mjs';
import { collectResearch, researchReport, findShows } from './centre001-research.mjs';
import { refreshMediaMonitor } from './centre001-media.mjs';
import { authorisedProjection } from './scoped-projection.mjs';
import { realWebmasterPreview, fixtureOverview, fixtureView } from './webmaster-preview.mjs';
import { committeeProjection, committeeDocument, executeCommitteeCommand, guardCommitteeTask } from './committee-governance.mjs';

export const securityHeaders = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
export function json(value, status = 200, extra = {}) {
  return new Response(JSON.stringify(value), { status, headers: { ...securityHeaders, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra } });
}
export async function readBody(request) {
  if ((request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase() !== 'application/json') throw new AppError('Send JSON request data.', 415);
  if (Number(request.headers.get('content-length')) > 32768) throw new AppError('This request is too large.', 413);
  const reader = request.body?.getReader();
  if (!reader) throw new AppError('Request details are required.');
  let size = 0; const parts = [];
  while (true) {
    const { done, value } = await reader.read(); if (done) break;
    size += value.byteLength;
    if (size > 32768) { await reader.cancel(); throw new AppError('This request is too large.', 413); }
    parts.push(value);
  }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
  try { return JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new AppError('The request was not valid JSON.'); }
}
export function requireSameOrigin(request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) throw new AppError('Changes must come from this workspace.', 403);
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite && !['same-origin', 'none'].includes(fetchSite)) throw new AppError('Cross-site changes are not accepted.', 403);
}
export async function api(request, { store, getActor, mode, workspace, demoSession, applicationsAvailable = false }) {
  try {
    const url = new URL(request.url);
    if (request.method === 'POST') requireSameOrigin(request);
    if (url.pathname === '/api/demo/session') {
      if (!demoSession) return json({ error: 'Not found.' }, 404);
      if (request.method !== 'POST') return json({ error: 'Use POST for this action.' }, 405);
      return demoSession(await readBody(request));
    }
    if (!['GET', 'POST'].includes(request.method)) return json({ error: 'Method not allowed.' }, 405);
    const state = normaliseState(await store.read());
    if (url.pathname === '/api/gamify' && request.method === 'GET') return json(gamifyProjection(state, { period: url.searchParams.get('period') ?? 'all', groupId: url.searchParams.get('groupId') ?? '', projectId: url.searchParams.get('projectId') ?? '' }, mode));
    if (url.pathname === '/api/public' && request.method === 'GET') return json(publicProjection(state, mode));
    const actor = await getActor(request, state);
    if (url.pathname === '/api/bootstrap' && request.method === 'GET') {
      const projection=authorisedProjection(state,actor,mode,workspace);
      if(mode==='pilot')projection.applicationsAvailable=Boolean(actor&&actor.role==='organiser'&&actor.access!=='scoped'&&applicationsAvailable);
      return json(projection);
    }
    if (!actor) return json({ error: 'Sign in before opening private workspace records.' }, 401);
    if (url.pathname === '/api/001/media') {
      const access = mode === 'pilot' && centre001Access(state, actor);
      if (!access) throw new AppError('This report requires 001 access.',403);
      if (request.method === 'GET') return json(state.centre001Media ?? null);
      if (!access.write) throw new AppError('Refreshing the monitor requires contributor access.',403);
      return json(await refreshMediaMonitor(store));
    }
    if (url.pathname === '/api/001/research' && request.method === 'POST') {
      if (mode !== 'pilot' || !centre001Access(state,actor)?.write) throw new AppError('This action requires 001 contributor access.',403);
      const data = await readBody(request);
      if (typeof data?.topic !== 'string' || !data.topic.trim() || data.topic.length > 140 || ![30,90,365].includes(data.days)) {
        throw new AppError('Enter public keywords and choose a search window.',400);
      }
      if (data.directory === true) return json({ shows:await findShows(data.topic.trim()) });
      return json(researchReport(await collectResearch(),data.topic.trim(),data.days));
    }
    if (url.pathname === '/api/export' && request.method === 'GET') return json(authorisedProjection(state, actor, mode, workspace), 200, { 'Content-Disposition': 'attachment; filename="p4a-workspace-export.json"' });
    // Existing verified private pilot organiser can inspect fictional examples
    // without migrating their account. This is not real Webmaster authority.
    const legacyOwnerPreview = mode === 'pilot' && actor.id === 'pilot-organiser' && actor.role === 'organiser' && !actor.access;
    if (url.pathname === '/api/access/showcase') {
      if (request.method !== 'GET') return json({error:'Fictional role views are read-only.'},403);
      if (!legacyOwnerPreview) return json({error:'This entry is for the existing private pilot organiser only.'},403);
      return json({...fixtureOverview(),ownerPreview:true});
    }
    if (url.pathname === '/api/access/preview') {
      if (request.method !== 'GET') return json({error:'The fictional role preview is read-only.'},403);
      if (legacyOwnerPreview) return json(fixtureView(url.searchParams.get('role') || 'webmaster',url.searchParams));
      return json(realWebmasterPreview(state,actor,url.searchParams.get('role') || 'webmaster',url.searchParams));
    }
    if (url.pathname === '/api/access' && request.method === 'GET') return json(accessOverview(state, actor));
    if (url.pathname === '/api/access' && request.method === 'POST') {
      if (mode === 'demo' || mode === 'showcase') throw new AppError('Technical access changes are unavailable in this demonstration.', 403);
      const outcome = changeAccess(state, actor, await readBody(request));
      if (!outcome.result.replayed && !(await store.compareAndSwap(state.revision, outcome.state))) return json({ error: 'The workspace changed. Refresh and try again.' }, 409);
      return json(outcome.result);
    }
    if (url.pathname === '/api/committee/document' && request.method === 'GET') return json(committeeDocument(state,actor,url.searchParams.get('committee'),url.searchParams.get('id'),Number(url.searchParams.get('version')),new Date(),mode),200,{'Cross-Origin-Resource-Policy':'same-origin'});
    if (url.pathname === '/api/committee' && request.method === 'GET') return json(committeeProjection(state,actor,url.searchParams.get('id'),new Date(),mode));
    if (url.pathname === '/api/committee' && request.method === 'POST') {
      const outcome=executeCommitteeCommand(state,actor,await readBody(request),new Date(),{mode});
      if(!outcome.result.replayed&&!(await store.compareAndSwap(state.revision,outcome.state)))return json({error:'The workspace changed. Refresh before saving.'},409);
      return json(outcome.result);
    }
    if (url.pathname === '/api/commands' && request.method === 'POST') {
      const command = await readBody(request);
      guardCommitteeTask(state,command);
      if (mode !== 'demo' && ['membership.apply', 'membership.review'].includes(command?.type)) {
        throw new AppError('Membership admission is not available until the required checks are in place.', 403);
      }
      const now = new Date();
      const effective = authorisedDomainActor(state, actor, command, now);
      const outcome = executeCommand(state, effective, command, now, { mode });
      if (!outcome.result.replayed && !(await store.compareAndSwap(state.revision, outcome.state))) return json({ error: 'The workspace changed. Refresh and try again.' }, 409);
      return json(outcome.result);
    }
    return json({ error: 'Not found.' }, 404);
  } catch (error) {
    if (error instanceof AppError) return json({ error: error.message }, error.status);
    return json({ error: 'The workspace is temporarily unavailable. No successful change has been confirmed.' }, 503);
  }
}
