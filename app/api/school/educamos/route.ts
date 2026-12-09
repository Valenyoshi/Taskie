import {isUser,json,requireUser} from "@/lib/http";
import {schoolBase} from "@/lib/educamos";
import {connectEducamos} from "@/lib/db";
export async function POST(request:Request){
 const user=await requireUser();if(!isUser(user))return user;
 if(user.isDemo)return json({error:"Creá una cuenta primero."},403);
 const body=await request.json().catch(()=>null) as {url?:unknown;username?:unknown;password?:unknown}|null;
 const url=typeof body?.url==="string"?schoolBase(body.url):null;
 if(!url||!new URL(url).hostname.endsWith(".educamos.com"))return json({error:"Ingresá una dirección oficial de Educamos."},400);
 if(typeof body?.username!=="string"||!body.username.trim()||typeof body.password!=="string"||!body.password||body.username.length>254||body.password.length>1024)return json({error:"Completá las credenciales."},400);
 if(!connectEducamos(user.id,url,body.username.trim(),body.password))return json({error:"Ya existe una conexión escolar original."},409);
 return json({ok:true});
}
