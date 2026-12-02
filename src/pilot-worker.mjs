import { api, json, securityHeaders } from './http.mjs';
import { verifiedPilotClaims, legacyPilotIdentity, resolvePilotActor } from './pilot-auth.mjs';
import { pilotStore } from './pilot-store.mjs';
import { reviewApplications } from './application-review.mjs';
import { AppError } from './errors.mjs';
import { centre001Access } from './scoped-access.mjs';
import { refreshWatches } from './centre001-research.mjs';
import { refreshMediaMonitor } from './centre001-media.mjs';

const pilotHeaders = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

export default {
  async scheduled(event, env) {
    if (env.PILOT_MODE !== 'private') return;
    const store=pilotStore(env,{id:'pilot-organiser',name:env.PILOT_ORGANISER_NAME});
    const now=new Date(event.scheduledTime);
    await Promise.all([refreshWatches(store,now),refreshMediaMonitor(store,now)]);
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    const dedicated = url.hostname === 'localcms001.p4a.xyz';
    const deskEntry = ['/001','/001/'].includes(url.pathname) || (dedicated && url.pathname === '/');
    if (env.PILOT_MODE !== 'private') {
      return json({ error: 'The private pilot is not configured.' }, 503, pilotHeaders);
    }
    const claims = await verifiedPilotClaims(request, env);
    const identity = legacyPilotIdentity(claims,env);
    if (!claims || (!identity && env.PILOT_SCOPED_ACCESS !== 'enabled')) return json({ error: 'Sign in with an invited Cloudflare Access account.' }, 401, pilotHeaders);
    let store;
    try {
      store = pilotStore(env, { id: 'pilot-organiser', name: env.PILOT_ORGANISER_NAME });
    } catch {
      return json({ error: 'The pilot database is unavailable.' }, 503, pilotHeaders);
    }

    const path = new URL(request.url).pathname;
    if (path.startsWith('/api/') && path !== '/api/applications' && !path.startsWith('/api/demo/')) {
      try {
        const response = await api(request, {
          store: {
            ...store,
            async read() {
              // Authorise the same fresh snapshot the API will use. This gate
              // also protects public/gamify projections before their early return.
              // Nothing is retained between requests; CAS still owns every write.
              let snapshot, actor;
              try {
                snapshot = await store.read();
                actor = resolvePilotActor(snapshot,claims,env);
              } catch {
                throw new AppError('The pilot database is unavailable.',503);
              }
              if (!actor) throw new AppError('Sign in with an authorised account.',401);
              return snapshot;
            },
          },
          getActor: async (_request, state) => resolvePilotActor(state,claims,env),
          mode: 'pilot',
          workspace: false,
          applicationsAvailable:typeof env.APPLICATIONS?.prepare==='function',
        });
        const secured = new Response(response.body, response);
        secured.headers.set('X-Robots-Tag', pilotHeaders['X-Robots-Tag']);
        return secured;
      } catch {
        return json({ error: 'The pilot database is unavailable.' }, 503, pilotHeaders);
      }
    }

    let actor;
    try {
      const snapshot = await store.read();
      actor = resolvePilotActor(snapshot,claims,env);
      if (actor && (deskEntry || path.startsWith('/room001/') || path === '/centre001-directory.json') && !centre001Access(snapshot,actor)) return json({error:'This directory requires access to 001.'},403,pilotHeaders);
    } catch {
      return json({ error: 'The pilot database is unavailable.' }, 503, pilotHeaders);
    }
    if (!actor) return json({ error: 'Sign in with an authorised account.' }, 401, pilotHeaders);
    if (path === '/api/applications') {
      if (actor.access === 'scoped' || !identity) return json({error:'Assigned applicant review is not enabled for this account.'},403,pilotHeaders);
      return reviewApplications(request,env.APPLICATIONS,identity,pilotHeaders);
    }
    if (path.startsWith('/api/demo/')) return json({ error: 'Not found.' }, 404, pilotHeaders);

    if (!['GET', 'HEAD'].includes(request.method)) return json({ error: 'Method not allowed.' }, 405, pilotHeaders);
    if (!env.ASSETS) return json({ error: 'The pilot interface is unavailable.' }, 503, pilotHeaders);
    const assetPath = deskEntry ? '/room001/' : dedicated && path === '/favicon.ico' ? '/room001/mark.svg' : path;
    const assetRequest = assetPath !== path ? new Request(new URL(assetPath,request.url),request) : request;
    const response = await env.ASSETS.fetch(assetRequest);
    const secured = new Response(response.body, response);
    for (const [key, value] of Object.entries({ ...securityHeaders, ...pilotHeaders })) secured.headers.set(key, value);
    return secured;
  },
};
