'use strict';
function mutationAutorisee(req, officiel='') {
 const h=req.headers||{};
 if (!/^application\/json(?:\s*;|$)/i.test(h['content-type']||'')) return false;
 if (h['sec-fetch-site']==='cross-site') return false;
 if (!h.origin) return true; // clients API non navigateur
 try {
  const origin=new URL(h.origin);
  if (origin.origin!==h.origin || !['http:','https:'].includes(origin.protocol)) return false;
  if (officiel && origin.origin===new URL(officiel).origin) return true;
  const local=/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(h.host||'');
  return origin.host===h.host && (origin.protocol==='https:' || local);
 } catch { return false; }
}
module.exports={mutationAutorisee};
