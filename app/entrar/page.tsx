import {oauthConfig} from "@/lib/school-oauth";
import {schoolMessage} from "@/lib/school-message";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/auth-panel";
import { getCurrentUser } from "@/lib/session";

export default async function EntrarPage({searchParams}:{searchParams:Promise<{school?:string}>}) {
  const notice=schoolMessage((await searchParams).school);
  const user = await getCurrentUser();
  if (user) redirect("/inicio");

  return (
    <main className="relative min-h-dvh">
      <div className="relative mx-auto grid min-h-dvh max-w-5xl items-center gap-8 px-5 py-16 md:grid-cols-2">
        <section>
          <p className="gradient-text font-display text-5xl leading-none sm:text-6xl">Taskie</p>
          <h1 className="mt-3 max-w-md text-lg leading-snug" style={{ fontFamily: "var(--font-app), sans-serif" }}>
            Las tareas del colegio, en un solo lugar.
          </h1>
          <Link href="/" className="mt-4 inline-block text-sm font-semibold text-muted-foreground">
            Ver la presentación
          </Link>
        </section>
        <AuthPanel google={Boolean(oauthConfig("google"))} microsoft={Boolean(oauthConfig("microsoft"))} notice={notice}/>
      </div>
    </main>
  );
}
