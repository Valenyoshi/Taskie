"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
export function EducamosConnect(){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const router=useRouter();
 async function submit(event:React.FormEvent<HTMLFormElement>){
 event.preventDefault();setBusy(true);setMessage("");
 try{const body=Object.fromEntries(new FormData(event.currentTarget));
 const res=await fetch("/api/school/educamos",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
 const result=await res.json() as {error?:string};
 if(!res.ok)setMessage(result.error||"No pude conectar.");else{setOpen(false);router.refresh();}
 }catch{setMessage("No pude conectar.");}finally{setBusy(false);}
 }
 return <div><button type="button" className="text-sm font-semibold" onClick={()=>setOpen(!open)}>+ Conectar Educamos</button>
 {open?<form onSubmit={submit} className="grid gap-2 mt-2">
 <label className="text-sm">URL del colegio<input name="url" required className="block w-full rounded-lg border p-2" placeholder="https://colegio.educamos.com"/></label>
 <label className="text-sm">Usuario<input name="username" required className="block w-full rounded-lg border p-2"/></label>
 <label className="text-sm">Contraseña<input name="password" type="password" required className="block w-full rounded-lg border p-2"/></label>
 <button disabled={busy} className="rounded-lg bg-primary text-primary-foreground p-2">{busy?"Conectando…":"Conectar"}</button>
 {message?<p role="alert" className="text-sm">{message}</p>:null}</form>:null}</div>;
}
