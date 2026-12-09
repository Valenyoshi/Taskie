import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { hashSync } from "bcryptjs";
import { createUser,findUserById,transaction } from "@/lib/db";
import { getCurrentUser,startSession } from "@/lib/session";
import { hashToken,safeEqual,newToken } from "@/lib/secret";
import { authorize,exchange,isProvider,oauthConfig,profile,proof } from "@/lib/school-oauth";
import { findConnection,identityKey,openRefresh,saveFlow,storeConnection,takeFlow } from "@/lib/school-connections";
export async function GET(request:Request,context:{params:Promise<{provider:string;action:string}>}){
 const {provider,action}=await context.params;
 if(!isProvider(provider)||!["start","callback"].includes(action))return new Response("No encontrado",{status:404});
 const c=oauthConfig(provider);
 if(!c)return new Response("Acceso escolar todavía no configurado.",{status:503});
 const current=await getCurrentUser();
 const params=new URL(request.url).searchParams;
 const back=current?"/configuracion":"/entrar";
 const cookie={httpOnly:true,sameSite:"lax" as const,secure:c.origin.startsWith("https:"),path:"/api/auth/school"};
 function finish(path:string){
 const r=NextResponse.redirect(new URL(path,c!.origin));r.cookies.set("taskie_school_state","",{...cookie,maxAge:0});return r;
 }
 if(action==="start"){
 const link=params.get("link")==="1";
 if((link&&(!current||current.isDemo))||(!link&&current))return finish(back+"?school=invalid");
 let timezone="America/Argentina/Buenos_Aires";const requested=params.get("tz");
 if(requested)try{new Intl.DateTimeFormat("es",{timeZone:requested});timezone=requested;}catch{}
 const p=proof();saveFlow({stateHash:hashToken(p.state),provider,verifier:p.verifier,userId:link?current!.id:null,timezone});
 const r=NextResponse.redirect(authorize(provider,p.state,p.challenge));r.cookies.set("taskie_school_state",p.state,{...cookie,maxAge:600});return r;
 }
 const state=params.get("state")||"",browser=(await cookies()).get("taskie_school_state")?.value||"";
 if(!state||!browser||!safeEqual(state,browser))return finish(back+"?school=invalid");
 const flow=takeFlow(hashToken(state));
 if(!flow||flow.provider!==provider||(flow.user_id??null)!==(current?.id??null)||current?.isDemo)return finish(back+"?school=invalid");
 const code=params.get("code");
 if(!code||params.has("error"))return finish(back+"?school=denied");
 try{
 const token=await exchange(provider,code,flow.verifier);
 const p=await profile(provider,token.access_token);
 const key=identityKey(provider,p.subject);
 const existing=findConnection(provider,key);
 if(current&&existing&&existing.user_id!==current.id)return finish(back+"?school=linked");
 if(!token.refresh_token&&!existing)return finish(back+"?school=permission");
 const refresh=token.refresh_token||openRefresh(existing!);
 const owner=transaction(()=>{
 const id=current?.id||existing?.user_id||crypto.randomUUID();
 if(!findUserById(id))createUser({id,name:p.name,username:"u-"+id,passwordHash:hashSync(newToken(),12),educamosUrl:null,educamosLogin:null,timezone:flow.timezone,isDemo:false});
 storeConnection(id,provider,key,p.label,refresh);return id;
 });
 if(!current)await startSession(owner);
 return finish(current?"/configuracion?school=ok":"/inicio");
 }catch{return finish(back+"?school=failed");}
}
