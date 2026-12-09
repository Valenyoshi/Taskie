import { createHash,randomBytes } from "node:crypto";
import type { Provider } from "./school-connections";
export function isProvider(s:string):s is Provider{return s==="google"||s==="microsoft";}
export function oauthConfig(provider:Provider){
 const g=provider==="google";
 const id=g?(process.env.GOOGLE_OAUTH_CLIENT_ID||process.env.GOOGLE_CLIENT_ID):(process.env.MICROSOFT_OAUTH_CLIENT_ID||process.env.MICROSOFT_CLIENT_ID);
 const secret=g?(process.env.GOOGLE_OAUTH_CLIENT_SECRET||process.env.GOOGLE_CLIENT_SECRET):(process.env.MICROSOFT_OAUTH_CLIENT_SECRET||process.env.MICROSOFT_CLIENT_SECRET);
 const origin=process.env.TASKIE_PUBLIC_URL;
 if(!id||!secret||!origin)return null;
 const u=new URL(origin);
 if(u.protocol!=="https:"&&!(u.protocol==="http:"&&["localhost","127.0.0.1"].includes(u.hostname)))throw Error("TASKIE_PUBLIC_URL debe usar HTTPS.");
 return {id,secret,origin:u.origin,redirect:u.origin+"/api/auth/school/"+provider+"/callback",
 authorize:g?"https://accounts.google.com/o/oauth2/v2/auth":"https://login.microsoftonline.com/organizations/oauth2/v2.0/authorize",
 token:g?"https://oauth2.googleapis.com/token":"https://login.microsoftonline.com/organizations/oauth2/v2.0/token",
 scope:g?"openid email profile https://www.googleapis.com/auth/classroom.courses.readonly https://www.googleapis.com/auth/classroom.coursework.me.readonly":"openid profile email offline_access User.Read EduRoster.ReadBasic EduAssignments.ReadBasic"};
}
export function proof(){const verifier=randomBytes(48).toString("base64url");return{verifier,state:randomBytes(32).toString("base64url"),challenge:createHash("sha256").update(verifier).digest("base64url")};}
export function authorize(provider:Provider,state:string,challenge:string){
 const c=oauthConfig(provider);if(!c)throw Error("OAuth no configurado.");
 const u=new URL(c.authorize);
 for(const [k,v] of Object.entries({client_id:c.id,redirect_uri:c.redirect,response_type:"code",scope:c.scope,state,code_challenge:challenge,code_challenge_method:"S256",prompt:provider==="google"?"consent select_account":"select_account"}))u.searchParams.set(k,v);
 if(provider==="google")u.searchParams.set("access_type","offline");return u;
}
type Token={access_token:string;refresh_token?:string};
async function tokenRequest(provider:Provider,params:Record<string,string>):Promise<Token>{
 const c=oauthConfig(provider);if(!c)throw Error("OAuth no configurado.");
 const r=await fetch(c.token,{method:"POST",body:new URLSearchParams({client_id:c.id,client_secret:c.secret,...params}),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(20000)});
 const data=await r.json() as Partial<Token>;
 if(!r.ok||!data.access_token)throw Error("La cuenta necesita volver a autorizar Taskie.");
 return{access_token:data.access_token,refresh_token:data.refresh_token};
}
export function exchange(provider:Provider,code:string,verifier:string){
 const c=oauthConfig(provider);if(!c)throw Error("OAuth no configurado.");
 return tokenRequest(provider,{grant_type:"authorization_code",code,code_verifier:verifier,redirect_uri:c.redirect});
}
export function refreshAccess(provider:Provider,refresh:string){return tokenRequest(provider,{grant_type:"refresh_token",refresh_token:refresh});}
export async function profile(provider:Provider,access:string){
 const endpoint=provider==="google"?"https://openidconnect.googleapis.com/v1/userinfo":"https://graph.microsoft.com/v1.0/me?$select=id,displayName,mail,userPrincipalName";
 const r=await fetch(endpoint,{headers:{Authorization:"Bearer "+access},redirect:"error",cache:"no-store",signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error("No pude identificar la cuenta.");
 const p=await r.json() as {sub?:string;id?:string;name?:string;displayName?:string;email?:string;mail?:string;userPrincipalName?:string};
 const subject=provider==="google"?p.sub:p.id;
 if(!subject)throw Error("Identidad inválida.");
 const name=(p.name||p.displayName||"Estudiante").trim().slice(0,40)||"Estudiante";
 return{subject,name,label:(p.email||p.mail||p.userPrincipalName||name).slice(0,200)};
}
