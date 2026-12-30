import { appendFileSync } from 'node:fs';
import { parseFeed } from './lib/rss.js';

// Explicit count requires RSSHub's configured account; the second instance has no credentials.
const account = 'http://127.0.0.1:1200';
const guest = 'http://127.0.0.1:1201';
async function probe(base, suffix) {
  try {
    const response=await fetch(base+'/twitter/user/City_Xtra'+suffix,{signal:AbortSignal.timeout(35000)});
    const body=await response.text();
    if(response.ok) return parseFeed(body).some(e=>e.link && e.date)?'ok':'empty';
    // Never print upstream messages, headers or cookie values.
    const flags=[
      ['invalid-cookie',/authentication cookie is not valid|invalid or expired token|token has expired/i],
      ['no-valid-token',/no valid twitter token|need Twitter credentials/i],
      ['login-required',/unauthorized|login required|\b401\b/i],
      ['rate-limit',/rate limit|too many requests|\b429\b/i],
      ['forbidden',/forbidden|\b403\b/i],
      ['network',/timed? ?out|ECONNRESET/i]
    ].filter(([,pattern])=>pattern.test(body)).map(([name])=>name);
    return response.status+':'+(flags.join(',')||'other');
  }catch{return 'network-or-invalid-feed'}
}
const [auth,publicRead]=await Promise.all([
  process.env.TWITTER_AUTH_TOKEN?probe(account,'/count=20'):'missing',
  probe(guest,'')
]);
console.log('[x-check] account='+auth+' public='+publicRead);
const mode=auth==='ok'?'account':publicRead==='ok'?'public':'unavailable';
appendFileSync(process.env.GITHUB_ENV,
  'X_ROUTE='+mode+'\nRSSHUB_URL='+(mode==='public'?guest:account)+'\n');
