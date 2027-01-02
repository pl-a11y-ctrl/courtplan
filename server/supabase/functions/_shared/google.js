// Google Play's side of a subscription: ask what a purchase is worth, confirm it, and check that a message is from Google.
// Plain JavaScript without imports, so the same file runs on the server (Deno) and in the tests (Node).
const enc=new TextEncoder();
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
export const sha=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('');

// a short-lived ticket for Google's API from the service account (its JSON file lies in the server's secrets)
export async function zugang(konto,f=fetch,now=Date.now()){
 const t=Math.floor(now/1000),teil=o=>b64u(enc.encode(JSON.stringify(o)));
 const kopf=teil({alg:'RS256',typ:'JWT'})+'.'+teil({iss:konto.client_email,scope:'https://www.googleapis.com/auth/androidpublisher',aud:'https://oauth2.googleapis.com/token',iat:t,exp:t+3600});
 const key=await crypto.subtle.importKey('pkcs8',unb(konto.private_key.replace(/-----[^-]+-----|\s/g,'')),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
 const jwt=kopf+'.'+b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,enc.encode(kopf)));
 const r=await f('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:jwt})});
 if(!r.ok)throw new Error('google-zugang '+r.status);
 return (await r.json()).access_token;
}

const STATUS={SUBSCRIPTION_STATE_ACTIVE:'aktiv',SUBSCRIPTION_STATE_CANCELED:'gekuendigt',SUBSCRIPTION_STATE_IN_GRACE_PERIOD:'zahlung_offen',
 SUBSCRIPTION_STATE_ON_HOLD:'pausiert',SUBSCRIPTION_STATE_PAUSED:'pausiert',SUBSCRIPTION_STATE_EXPIRED:'abgelaufen'};
// Google's answer in Courtplan's words; null when there is nothing to unlock (for example a payment still pending)
export function lesen(g,produkt){
 const status=STATUS[g&&g.subscriptionState],z=((g&&g.lineItems)||[]).filter(l=>l.productId===produkt&&l.expiryTime).sort((a,b)=>Date.parse(b.expiryTime)-Date.parse(a.expiryTime))[0];
 if(!status||!z)return null;
 const plan=z.offerDetails&&z.offerDetails.basePlanId;if(plan!=='monat'&&plan!=='jahr')return null;
 return {status,plan,bis:new Date(z.expiryTime).toISOString(),probe:z.offerDetails.offerId==='probe14'&&!!(z.offerPhase&&z.offerPhase.freeTrial),
  bestellnr:z.latestSuccessfulOrderId||g.latestOrderId||null,konto:(g.externalAccountIdentifiers&&g.externalAccountIdentifiers.obfuscatedExternalAccountId)||null,
  bestaetigen:g.acknowledgementState==='ACKNOWLEDGEMENT_STATE_PENDING'};
}
const API='https://androidpublisher.googleapis.com/androidpublisher/v3/applications/';
export async function kauf(paket,produkt,token,zug,f=fetch){
 const h={Authorization:'Bearer '+zug},r=await f(`${API}${paket}/purchases/subscriptionsv2/tokens/${encodeURIComponent(token)}`,{headers:h});
 if(r.status===400||r.status===404||r.status===410)return null;   // no such purchase
 if(!r.ok)throw new Error('google-kauf '+r.status);
 return lesen(await r.json(),produkt);
}
// without this Google gives the money back after three days
export async function bestaetigen(paket,produkt,token,zug,f=fetch){
 const r=await f(`${API}${paket}/purchases/subscriptions/${produkt}/tokens/${encodeURIComponent(token)}:acknowledge`,{method:'POST',headers:{Authorization:'Bearer '+zug,'Content-Type':'application/json'},body:'{}'});
 if(!r.ok)throw new Error('google-bestaetigen '+r.status);
}

// a message is from Google only with a ticket that Google signed, for this address and from the expected account
export async function vonGoogle(kopf,{fuer,absender},f=fetch,now=Date.now()){
 try{const [h,p,s]=String(kopf||'').replace(/^Bearer /,'').split('.'),H=JSON.parse(new TextDecoder().decode(unb(h))),P=JSON.parse(new TextDecoder().decode(unb(p)));
  if(H.alg!=='RS256'||!fuer||!absender||P.aud!==fuer||P.email!==absender||P.email_verified!==true||!/^(https:\/\/)?accounts\.google\.com$/.test(P.iss)||!(P.exp*1000>now))return false;
  const k=((await (await f('https://www.googleapis.com/oauth2/v3/certs')).json()).keys||[]).find(k=>k.kid===H.kid);if(!k)return false;
  const key=await crypto.subtle.importKey('jwk',k,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,unb(s),enc.encode(h+'.'+p));
 }catch(e){return false}
}
