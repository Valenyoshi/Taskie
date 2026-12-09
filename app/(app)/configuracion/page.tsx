import {EducamosConnect} from "@/components/educamos-connect";
import {SchoolButtons} from "@/components/school-buttons";
import {connections} from "@/lib/school-connections";
import {oauthConfig} from "@/lib/school-oauth";
import {schoolMessage} from "@/lib/school-message";
import { redirect } from "next/navigation";
import { CoursePicker } from "@/components/course-picker";
import { NotifyToggle } from "@/components/notify-card";
import { ThemePicker } from "@/components/theme-picker";
import { getCurrentUser } from "@/lib/session";

export default async function ConfiguracionPage({searchParams}:{searchParams:Promise<{school?:string}>}) {
  const notice=schoolMessage((await searchParams).school);
  const session = await getCurrentUser();
  if (!session) redirect("/entrar");
  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl bg-card p-4 space-y-3">
        <h2 className="font-display text-xl">Cuentas escolares</h2>
        {notice?<p role="status" className="text-sm">{notice}</p>:null}
        {session.isDemo?<p className="text-sm">Creá una cuenta para conectar tu colegio.</p>:<>
        {session.educamosPasswordEnc?<p className="text-sm">Conexión original: {session.platform==="educamos"?"Educamos y Moodle":session.platform==="teams"?"Teams":"Classroom"}</p>:null}
        {connections(session.id).map(c=><div key={c.id} className="rounded-xl bg-muted p-2 text-sm"><p className="font-semibold">{c.provider==="google"?"Classroom":"Teams"} · {c.label}</p>{c.last_error?<p className="text-destructive">{c.last_error}</p>:null}</div>)}
        <SchoolButtons link google={Boolean(oauthConfig("google"))} microsoft={Boolean(oauthConfig("microsoft"))}/>
        {!session.educamosPasswordEnc?<EducamosConnect/>:null}
        </>}
        {session.lastSyncAt?<p className="text-xs text-muted-foreground">Último intento de actualización: {new Date(session.lastSyncAt).toLocaleString("es",{timeZone:session.timezone})}</p>:null}
      </section>
      <CoursePicker courses={session.courseOptions} selected={session.courseChoice} />
      <ThemePicker equipped={session.equippedTheme} />
      <NotifyToggle enabled={session.notificationsEnabled} />
    </div>
  );
}
