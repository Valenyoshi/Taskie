"use client";

import { useState } from "react";
import { SchoolButtons } from "./school-buttons";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AuthPanel({google,microsoft,notice}:{google:boolean;microsoft:boolean;notice:string|null}) {
  const router = useRouter();
  const [mode, setMode] = useState<"entrar" | "crear">("crear");
  const [school, setSchool] = useState<"educamos" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [syncNote, setSyncNote] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const payload = Object.fromEntries(form.entries());
    const res = await fetch(mode === "crear" ? "/api/auth/register" : "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...payload, timezone }),
    });
    const data = (await res.json()) as { error?: string; syncError?: string | null };
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "No pude entrar.");
      return;
    }
    if (data.syncError) setSyncNote(data.syncError);
    router.push("/inicio");
    router.refresh();
  }

  async function demo() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("No pude armar la cuenta de prueba.");
      return;
    }
    router.push("/inicio");
    router.refresh();
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-card shadow-xl ring-1 ring-gold/40">
      <div className="flow-gradient h-2" />
      <div className="p-5">
      <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
        <button
          type="button"
          className={`rounded-md py-2 text-sm font-medium ${mode === "crear" ? "bg-card shadow-sm" : ""}`}
          onClick={() => setMode("crear")}
        >
          Crear cuenta
        </button>
        <button
          type="button"
          className={`rounded-md py-2 text-sm font-medium ${mode === "entrar" ? "bg-card shadow-sm" : ""}`}
          onClick={() => setMode("entrar")}
        >
          Ya tengo cuenta
        </button>
      </div>
      <div className="mt-4"><SchoolButtons google={google} microsoft={microsoft}/></div>
      {notice?<p role="status" className="mt-2 text-sm">{notice}</p>:null}
      <form className="mt-5 flex flex-col gap-3" onSubmit={onSubmit}>
        {mode === "crear" ? (
          <>
            <Field label="Tu nombre" name="name" placeholder="Cómo querés que te llamemos" autoComplete="name" />
            <Field label="Usuario de acceso" name="username" placeholder="Ej. valen.23" autoComplete="username" />
            <Field label="Contraseña de Taskie" name="password" type="password" autoComplete="new-password" />
            <button type="button" aria-pressed={school==="educamos"} onClick={()=>setSchool(school==="educamos"?null:"educamos")} className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm"><EducamosLogo/>{school==="educamos"?"Quitar Educamos":"Conectar Educamos (opcional)"}</button>
            {school?<><input type="hidden" name="platform" value={school}/>
              <Field label="Dirección del colegio" name="educamosUrl" placeholder="https://tucolegio.educamos.com"/>
              <Field label="Usuario de Educamos" name="educamosUsername" autoComplete="off"/>
              <Field label="Contraseña de Educamos" name="educamosPassword" type="password" autoComplete="off"/>
            </>:null}
          </>
        ) : (
          <>
            <Field label="Usuario" name="username" autoComplete="username" />
            <Field label="Contraseña" name="password" type="password" autoComplete="current-password" />
          </>
        )}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {syncNote ? <p className="text-sm">{syncNote}</p> : null}
        <Button className="h-11" type="submit" disabled={busy}>
          {mode === "crear" ? "Crear cuenta" : "Entrar"}
        </Button>
      </form>
      <Button className="mt-3 h-11 w-full" variant="outline" disabled={busy} onClick={() => void demo()}>
        Probar con tareas de ejemplo
      </Button>
      </div>
    </div>
  );
}

function EducamosLogo() {
  return <img src="/educamos.png" alt="" className="size-12" />;
}

function Field({
  label,
  name,
  type = "text",
  placeholder,
  autoComplete,
  required = true,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} required={required} placeholder={placeholder} autoComplete={autoComplete} className="h-11" />
    </div>
  );
}
