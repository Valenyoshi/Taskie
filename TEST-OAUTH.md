# Taskie — rama de pruebas OAuth

No desplegar directamente a producción. Usar una copia de datos separada y cuentas de prueba autorizadas.

## Arranque local

- Node.js 22, npm ci.
- Copiar .env.example a .env.local. Configurar TASKIE_PUBLIC_URL=http://localhost:43123.
- Registrar URI exactas http://localhost:43123/api/auth/school/google/callback y http://localhost:43123/api/auth/school/microsoft/callback (si Microsoft no admite esa URI, usar HTTPS de staging).
- Google Cloud: habilitar Classroom API, crear cliente OAuth web, configurar consentimiento y usuarios de prueba; GOOGLE_OAUTH_CLIENT_ID y GOOGLE_OAUTH_CLIENT_SECRET.
- Microsoft Entra: aplicación web multitenant de cuentas organizacionales; permisos delegados User.Read, EduRoster.ReadBasic, EduAssignments.ReadBasic, offline_access, openid, profile, email; configurar MICROSOFT_OAUTH_CLIENT_ID y MICROSOFT_OAUTH_CLIENT_SECRET. El colegio puede requerir consentimiento de administrador.
- npm run dev; abrir http://localhost:43123.
- Los secretos de GitHub Actions no se inyectan automáticamente en el servidor local o el hosting. No subir .env.local al repositorio.

## Pruebas manuales

1. Probar modo de ejemplo sin credenciales.
2. Crear dos perfiles con el mismo nombre y diferentes usuarios; verificar acceso separado.
3. Autorizar Google; comprobar cursos y tareas.
4. En Configuración, conectar Microsoft y una segunda cuenta Google autorizada; pulsar Actualizar.
5. Confirmar que las tareas pertenecen a cada cuenta y que no se mezclan entre usuarios.
6. Probar consentimiento cancelado, acceso denegado, segundo factor y expiración de sesión.
7. Verificar que se conservan las entregas Educamos/Moodle de cuentas existentes.

## Límites de esta beta

- OAuth de Google y Microsoft es de lectura; no entrega tareas ni habilita el flujo especial de lectura de Teams. Las tareas sin fecha se omiten.
- Se permiten varias cuentas OAuth, pero una sola conexión original Educamos/Moodle o Teams/Classroom antigua. Las antiguas no migran automáticamente; enlazar una cuenta ya importada por el sistema antiguo puede duplicar tareas. No se ofrece aún desconexión ni eliminación de conexiones.
- El modo de prueba no acredita que las APIs funcionen con todos los colegios. Revisar privacidad y consentimiento antes de enviar datos escolares a proveedores de IA.
- La cuenta OAuth creada desde cero entra con su proveedor, no con un usuario y contraseña local.
