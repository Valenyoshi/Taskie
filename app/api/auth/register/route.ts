import { hashSync } from "bcryptjs";
import { createUser, findUserByUsername } from "@/lib/db";
import { schoolBase } from "@/lib/educamos";
import { json } from "@/lib/http";
import { startSession } from "@/lib/session";
import { syncUser } from "@/lib/sync";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    name?: string;
    username?: string;
    password?: string;
    educamosUrl?: string;
    educamosUsername?: string;
    educamosPassword?: string;
    teamsUsername?: string;
    teamsPassword?: string;
    classroomUsername?: string;
    classroomPassword?: string;
    timezone?: string;
    platform?: string;
  } | null;
  if (!body) return json({ error: "No entendí los datos." }, 400);

  const name = body.name?.trim().replace(/\s+/g, " ") ?? "";
  const username = body.username?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  const educamosUrl = body.educamosUrl?.trim() ?? "";
  const educamosUsername = body.educamosUsername?.trim() ?? "";
  const educamosPassword = body.educamosPassword ?? "";
  const timezone = body.timezone?.trim() || "America/Argentina/Buenos_Aires";
  const platform =
    body.platform === "teams" ? "teams" : body.platform === "classroom" ? "classroom" : body.platform === "educamos" ? "educamos" : "";

  if (name.length < 2 || name.length > 40) return json({ error: "El nombre tiene que tener entre 2 y 40 letras." }, 400);
  if (!/^[a-z0-9._-]{3,40}$/.test(username)) return json({ error: "Elegí un usuario de 3 a 40 caracteres." }, 400);
  if (password.length < 6) return json({ error: "La contraseña de Taskie necesita al menos 6 caracteres." }, 400);
  if (platform === "teams" || platform === "classroom") return json({ error: "Usá el acceso oficial de Google o Microsoft." }, 400);
  if (platform === "educamos" && (!educamosUrl || !educamosUsername || !educamosPassword)) {
    return json({ error: "Completá la URL del colegio, el usuario y la contraseña de Educamos." }, 400);
  }
  const schoolUrl = platform === "educamos" ? schoolBase(educamosUrl) : null;
  if (platform === "educamos" && (!schoolUrl || !new URL(schoolUrl).hostname.endsWith(".educamos.com"))) {
    return json({ error: "No reconocí ese enlace. Pegá cualquier página de Educamos de tu colegio, por ejemplo https://tucolegio.educamos.com." }, 400);
  }
  if (findUserByUsername(username)) return json({ error: "Ese usuario ya está elegido. Tu nombre puede repetirse." }, 400);

  const id = crypto.randomUUID();
  createUser({
    id,
    name,
    username,
    passwordHash: hashSync(password, 12),
    educamosUrl: schoolUrl,
    educamosLogin: platform === "educamos" ? { username: educamosUsername, password: educamosPassword } : null,
    lmsUrl: null,
    timezone,
    isDemo: false,
    platform: "educamos",
  });
  await startSession(id);
  const sync = platform ? await syncUser(id) : { ok: true, error: undefined };
  return json({ ok: true, syncError: sync.ok ? null : sync.error ?? null });
}
