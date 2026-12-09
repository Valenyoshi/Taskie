"use client";
export function SchoolButtons({google,microsoft,link=false}:{google:boolean;microsoft:boolean;link?:boolean}){
 function start(provider:string){
 const p=new URLSearchParams({tz:Intl.DateTimeFormat().resolvedOptions().timeZone});
 if(link)p.set("link","1");window.location.assign("/api/auth/school/"+provider+"/start?"+p.toString());
 }
 return <div className="grid gap-2">
 {google?<button type="button" onClick={()=>start("google")} className="flex min-h-11 items-center justify-center gap-3 rounded-xl border bg-card px-3 text-sm font-semibold"><img src="/classroom.svg" alt="" className="size-6"/>{link?"Conectar Google Classroom":"Continuar con Google"}</button>:null}
 {microsoft?<button type="button" onClick={()=>start("microsoft")} className="flex min-h-11 items-center justify-center gap-3 rounded-xl border bg-card px-3 text-sm font-semibold"><img src="/teams.svg" alt="" className="size-6"/>{link?"Conectar Microsoft Teams":"Continuar con Microsoft"}</button>:null}
 {!google&&!microsoft?<p className="text-xs text-muted-foreground">Los accesos oficiales todavía no están configurados.</p>:null}
 </div>;
}
