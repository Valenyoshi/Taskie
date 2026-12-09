import type { RemoteTask } from "./educamos";
import type { SchoolCourse } from "./courses";
import {type Connection,openRefresh,rotateRefresh} from "./school-connections";
import {refreshAccess} from "./school-oauth";
async function get<T>(raw:string,token:string,host:string):Promise<T>{
 const url=new URL(raw);
 if(url.protocol!=="https:"||url.hostname!==host||url.port||url.username||url.password)throw Error("URL inválida.");
 const r=await fetch(url,{headers:{Authorization:"Bearer "+token},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw Error(r.status===403?"El colegio no autorizó el acceso a las tareas.":"No pude consultar las tareas.");
 return r.json() as Promise<T>;
}
async function google<T>(path:string,field:string,token:string):Promise<T[]>{
 const u=new URL("https://classroom.googleapis.com/v1/"+path),all:T[]=[];
 for(let i=0;i<100;i++){const p=await get<Record<string,unknown>>(u.href,token,"classroom.googleapis.com");
 if(Array.isArray(p[field]))all.push(...p[field] as T[]);
 if(typeof p.nextPageToken!=="string"||!p.nextPageToken)return all;u.searchParams.set("pageToken",p.nextPageToken);}
 throw Error("Demasiadas páginas.");
}
async function graph<T>(path:string,token:string):Promise<T[]>{
 let url="https://graph.microsoft.com/v1.0/"+path;const all:T[]=[];
 for(let i=0;i<100;i++){const p=await get<{value?:T[];"@odata.nextLink"?:string}>(url,token,"graph.microsoft.com");
 all.push(...(p.value??[]));if(!p["@odata.nextLink"])return all;url=p["@odata.nextLink"];}
 throw Error("Demasiadas páginas.");
}
type GC={id:string;name:string};
type GW={id:string;title:string;description?:string;alternateLink?:string;dueDate?:{year:number;month:number;day:number};dueTime?:{hours?:number;minutes?:number;seconds?:number}};
type GS={courseWorkId:string;state:string};
type MC={id:string;displayName:string};
type MW={id:string;classId:string;displayName:string;dueDateTime?:string;webUrl?:string;instructions?:{content?:string};status?:string};
const enc=encodeURIComponent;
function link(raw:string|undefined,host:string){try{const u=new URL(raw||"");if(u.protocol==="https:"&&u.hostname===host&&!u.username&&!u.password)return u.href;}catch{}return "https://"+host+"/";}
export async function readSchool(c:Connection):Promise<{tasks:RemoteTask[];courses:SchoolCourse[]}>{
 const old=openRefresh(c),access=await refreshAccess(c.provider,old),token=access.access_token;
 if(access.refresh_token&&access.refresh_token!==old)rotateRefresh(c,access.refresh_token);
 const tasks:RemoteTask[]=[],courses:SchoolCourse[]=[];
 const key=(id:string)=>"oauth:"+c.id+":"+id;
 if(c.provider==="google"){
 const rooms=await google<GC>("courses?studentId=me&courseStates=ACTIVE","courses",token);
 for(const room of rooms){
 courses.push({id:key(room.id),label:room.name+" · Classroom"});
 const root="courses/"+enc(room.id)+"/courseWork";
 const work=await google<GW>(root+"?courseWorkStates=PUBLISHED","courseWork",token);
 const subs=await google<GS>(root+"/-/studentSubmissions?userId=me","studentSubmissions",token);
 const statuses=new Map(subs.map(s=>[s.courseWorkId,s.state]));
 for(const item of work){
 if(!item.dueDate||!item.id||!item.title)continue;
 const d=item.dueDate,t=item.dueTime;
 const due=new Date(Date.UTC(d.year,d.month-1,d.day,t?.hours??0,t?.minutes??0,t?.seconds??0));if(!Number.isFinite(due.getTime()))continue;
 const done=["TURNED_IN","RETURNED"].includes(statuses.get(item.id)||"");
 tasks.push({externalId:key(room.id)+":"+item.id,subject:room.name,title:item.title,description:item.description||"",dueAt:due.toISOString(),status:done?"done":"pending",needsFile:false,url:link(item.alternateLink,"classroom.google.com"),courseKey:key(room.id)});
 }}
 }else{
 const rooms=await graph<MC>("education/me/classes?$select=id,displayName",token);
 const names=new Map(rooms.map(r=>[r.id,r.displayName]));
 for(const r of rooms)courses.push({id:key(r.id),label:r.displayName+" · Teams"});
 const work=await graph<MW>("education/me/assignments",token);
 for(const item of work){
 if(!item.classId||!item.id||!item.displayName||!item.dueDateTime||!Number.isFinite(Date.parse(item.dueDateTime))||item.status==="draft")continue;
 const subs=await graph<{status:string}>("education/classes/"+enc(item.classId)+"/assignments/"+enc(item.id)+"/submissions",token);
 const done=subs.some(s=>["submitted","returned"].includes(s.status)),subject=names.get(item.classId)||"Teams";
 if(!courses.some(x=>x.id===key(item.classId)))courses.push({id:key(item.classId),label:subject+" · Teams"});
 tasks.push({externalId:key(item.classId)+":"+item.id,subject,title:item.displayName,description:(item.instructions?.content||"").replace(/<[^>]*>/g," ").slice(0,8000),dueAt:new Date(item.dueDateTime).toISOString(),status:done?"done":"pending",needsFile:false,url:link(item.webUrl,"teams.microsoft.com"),courseKey:key(item.classId)});
 }}
 return{tasks,courses};
}
