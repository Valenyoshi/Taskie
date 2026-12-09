import { getDb, findUserById } from "./db";
import { blindIndex, withUserKey } from "./secret";
export type Provider = "google" | "microsoft";
export type Connection = { id: string; user_id: string; provider: Provider; identity: string; label: string; refresh_enc: string; last_error: string | null };
function db(){
 const d=getDb();
 d.exec(`CREATE TABLE IF NOT EXISTS school_connections (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL, provider TEXT NOT NULL, identity TEXT NOT NULL,
 label TEXT NOT NULL, refresh_enc TEXT NOT NULL, last_error TEXT, UNIQUE(provider,identity));
 CREATE INDEX IF NOT EXISTS school_connections_user ON school_connections(user_id);
 CREATE TABLE IF NOT EXISTS school_oauth_flows (state_hash TEXT PRIMARY KEY, provider TEXT NOT NULL, verifier TEXT NOT NULL, user_id TEXT, timezone TEXT NOT NULL, expires INTEGER NOT NULL);`);
 return d;
}
export function identityKey(provider:Provider,subject:string){return blindIndex("school-oauth:"+provider,subject);}
export function findConnection(provider:Provider,identity:string){return db().prepare("SELECT * FROM school_connections WHERE provider=? AND identity=?").get(provider,identity) as Connection|undefined;}
export function connections(userId:string){return db().prepare("SELECT * FROM school_connections WHERE user_id=? ORDER BY provider,label").all(userId) as Connection[];}
export function storeConnection(userId:string,provider:Provider,identity:string,label:string,refresh:string){
 const d=db();
 return d.transaction(()=>{
 const existing=findConnection(provider,identity);
 if(existing&&existing.user_id!==userId)throw Error("Cuenta ya vinculada.");
 const user=findUserById(userId);
 if(!user?.dataKeyEnc)throw Error("Cofre no disponible.");
 const id=existing?.id??crypto.randomUUID();
 const encrypted=withUserKey(userId,user.dataKeyEnc,b=>b.seal("school-refresh:"+id,refresh));
 d.prepare(`INSERT INTO school_connections(id,user_id,provider,identity,label,refresh_enc) VALUES(?,?,?,?,?,?)
 ON CONFLICT(provider,identity) DO UPDATE SET label=excluded.label,refresh_enc=excluded.refresh_enc,last_error=NULL WHERE school_connections.user_id=excluded.user_id`).run(id,userId,provider,identity,label,encrypted);
 return id;
 })();
}
export function openRefresh(c:Connection){
 const user=findUserById(c.user_id);if(!user?.dataKeyEnc)throw Error("Cofre no disponible.");
 return withUserKey(user.id,user.dataKeyEnc,b=>b.open("school-refresh:"+c.id,c.refresh_enc));
}
export function rotateRefresh(c:Connection,refresh:string){
 const user=findUserById(c.user_id);if(!user?.dataKeyEnc)throw Error("Cofre no disponible.");
 const encrypted=withUserKey(user.id,user.dataKeyEnc,b=>b.seal("school-refresh:"+c.id,refresh));
 db().prepare("UPDATE school_connections SET refresh_enc=? WHERE id=? AND user_id=? AND refresh_enc=?").run(encrypted,c.id,user.id,c.refresh_enc);
}
export function connectionError(id:string,error:string|null){db().prepare("UPDATE school_connections SET last_error=? WHERE id=?").run(error,id);}
export function saveFlow(f:{stateHash:string;provider:Provider;verifier:string;userId:string|null;timezone:string}){
 const d=db();d.prepare("DELETE FROM school_oauth_flows WHERE expires<?").run(Date.now());
 d.prepare("INSERT INTO school_oauth_flows VALUES(?,?,?,?,?,?)").run(f.stateHash,f.provider,f.verifier,f.userId,f.timezone,Date.now()+600000);
}
export function takeFlow(hash:string){
 const d=db();return d.transaction(()=>{
 const row=d.prepare("SELECT * FROM school_oauth_flows WHERE state_hash=?").get(hash) as {provider:Provider;verifier:string;user_id:string|null;timezone:string;expires:number}|undefined;
 d.prepare("DELETE FROM school_oauth_flows WHERE state_hash=?").run(hash);
 return row&&row.expires>=Date.now()?row:undefined;
 })();
}
