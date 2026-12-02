# CoFound UE — Protocolo Maestro de Smoke Test End-to-End (Edición Definitiva Lanzamiento Día 11)

**Versión:** 3.0 (Definitiva Pre-Lanzamiento Día 11 — Post Auditoría Integral, `sw.js v4`, SEO/JSON-LD, Estabilidad Chat/i18n y Kit Físico QR)  
**Responsable QA:** Marc Cubero Cantavella (con apoyo opcional de Juan en pruebas multicuentas y móvil)  
**Entorno bajo prueba:** Producción real — `https://www.cofoundue.es` (Proyecto Firebase: `cofound-ue`, Plan Spark)  
**Objetivo:** Certificar de forma empírica, trazable y sin ángulos muertos el **100 % de las rutas, flujos de negocio, reglas de seguridad, experiencia PWA móvil y puntos de entrada físicos (QR de cartelería y aula)** antes de abrir el registro en directo a los estudiantes el **Día 11**.

---

## Parte I · Certificación Automatizada Pre-Vuelo (62/62 Verificaciones Superadas ✅)

Antes de ejecutar el recorrido humano con multicuentas, la base técnica del repositorio y del despliegue en producción cuenta con **62 comprobaciones automatizadas verificadas**:

| Suite Automatizada | Alcance Real Verificado | Estado Actual | Evidencia / Referencia |
| --- | --- | --- | --- |
| **1. Infraestructura, SEO, Redes y PWA Estática (`13/13`)** | Redirección `308` (`cofound-ue.vercel.app` y `cofoundue.es` → `https://www.cofoundue.es/`); `/sw.js` **`v4`** (`cofound-static-v4` con `Cache-Control: no-cache` y los **7 estáticos vivos** respondiendo `200 OK`); `/manifest.webmanifest` con iconos `?v=2`; favicons limpios sin duplicado `16×16`; JSON-LD `Organization` con `sameAs` (Instagram, LinkedIn, GitHub); `/robots.txt`, `/sitemap.xml` (4 URLs públicas registradas en Google Search Console) y las 3 páginas legales activas. | ✅ **13 / 13 PASS** | `app/layout.tsx`, `app/manifest.ts`, `public/sw.js` |
| **2. Cabeceras HTTP, CSP y Blindaje Google Cloud (`Fase 3`)** | 7 cabeceras de seguridad activas en producción (`CSP` sin `'unsafe-eval'` en prod, `object-src 'none'`, `frame-ancestors 'none'`, `HSTS` preload, `COOP`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`). API Key restringida a orígenes autorizados y 4 APIs estrictas; **Protección contra enumeración de correos** activa; lectura anónima en Firestore denegada con `403 PERMISSION_DENIED`. | ✅ **Verificado en vivo** | `next.config.mjs`, Google Cloud Console |
| **3. Navegador Real Chrome Headless CDP (`8/8`)** | Renderizado sin scroll horizontal en **Escritorio (`1440×900`)** y **Móvil (`375×812`)**; Service Worker `v4` instalado y en estado `activeState: "activated"`; conmutación `ES ↔ EN` estable sin re-suscripciones espurias; validaciones de cliente (`@gmail.com` rechazado, `< 8` caracteres rechazado, casilla RGPD obligatoria); rutas privadas protegidas por `ProtectedRoute`; `0` errores de consola y `0` violaciones CSP. | ✅ **8 / 8 PASS** | Chrome DevTools Protocol sobre `www.cofoundue.es` |
| **4. Reglas Firestore + Ciclo E2E en Emulador (`41/41`)** | Esquemas cerrados (`hasOnly`), validación contra `request.time`, privacidad RGPD (`users` sin `list` ni exposición de `email`), ID determinista `projectId_uid`, bloqueo de postulaciones a `demo-*`, mensajes validados por pertenencia y estado `!= 'rejected'`, telemetría `client_errors` acotada y simulación completa con 4 cuentas (creadora, aceptada, rechazada y no verificada). | ✅ **41 / 41 PASS** | `tests/rules.test.ts` (`vitest` + Firestore Emulator) |

### Comandos de verificación rápida local (ejecutar si se toca cualquier línea de código antes del Día 11)
```powershell
npm run lint
npx --no-install firebase emulators:exec --only firestore --project cofound-ue-test "npm run test"
npm run build
```
*(Criterio obligatorio: `0` warnings/errores de ESLint, `41/41` tests en verde y `16/16` rutas compiladas).*

---

## Parte II · Preparación de la Matriz Humana End-to-End (3 Cuentas + Móvil Real + Red Campus)

Para cubrir todos los estados reales (creador, candidata aceptada, candidato rechazado, usuario sin perfil completado, chat cruzado en vivo y baja de cuenta RGPD) sin contaminar datos reales, se utilizan **3 cuentas institucionales** en **3 contextos de navegador aislados**.

### 0.1. Matriz de cuentas de prueba (Truco de subdirecciones `+alias`)
Tanto el validador de cliente (`app/page.tsx`) como `firestore.rules` admiten los dos dominios oficiales de la universidad (`@live.uem.es` y `@universidadeuropea.es`) y soportan alias estándar `+`:

| Rol en el Smoke Test | Correo sugerido | Dispositivo y Navegador | Propósito en la prueba |
| --- | --- | --- | --- |
| **Cuenta A · Fundadora** | Tu cuenta real (`tucorreo@live.uem.es`) | **PC · Chrome ventana normal** (`1440px+`) | Crea, edita y elimina el proyecto de prueba; recibe candidaturas; acepta a `B`, rechaza a `C` y gestiona el chat. |
| **Cuenta B · Candidata Aceptada + PWA Móvil** | `tucorreo+smokeb@live.uem.es` *(o cuenta de Juan)* | **PC · Chrome Incógnito** **+** **Móvil físico (Safari iOS / Chrome Android)** | Registro desde cero, verificación, postulación con nota inicial, aceptación, chat móvil en PWA, modo avión offline y baja final RGPD. |
| **Cuenta C · Candidata Rechazada / Sin Perfil / IDOR** | `tucorreo+smokec@live.uem.es` *(o 2.ª cuenta de apoyo)* | **PC · Microsoft Edge** (o Firefox) | Verifica el bloqueo sin perfil (`4.1`), sube los contadores a `2`, recibe **rechazo**, comprueba el chat en **solo lectura** (`8.6`), intenta sabotaje `IDOR` (`9.1`) y prueba el borrado con clave errónea y correcta (`12.1–12.2`). |

> **Notas previas importantes:**
> 1. Los correos enviados a `tucorreo+smokeb@live.uem.es` y `tucorreo+smokec@live.uem.es` llegan a la bandeja principal (o carpeta *Correo no deseado / Otros*) de `tucorreo@live.uem.es`.
> 2. Antes de empezar el Bloque 10, elimina cualquier instalación previa de la PWA de CoFound UE en tu teléfono para validar la instalación limpia con los iconos `?v=2` y `sw.js v4`.
> 3. **Orden estrictamente secuencial:** Los **Bloques 1 a 12** están encadenados para que el **Bloque 12** destruya automáticamente todos los datos de prueba dejando producción impoluta para el evento.

### 0.2. Leyenda de registro
Marca cada casilla durante la prueba: `✅ Pasa` · `❌ Falla` · `⚠️ Observación menor`.

---

## Bloque 1 · Pre-Flight Físico (QR Impreso), Red del Campus, SEO y Service Worker `v4` (4 pruebas)

| ID | Prueba | Pasos exactos | Resultado esperado | Estado |
| --- | --- | --- | --- | --- |
| **1.1** | Escaneo real del **QR físico** de cartelería / diapositiva | Con la cámara nativa de un **iPhone** y de un **Android**, escanea a `~1–1,5 m` de distancia el QR del cartel impreso (`Poster-FINAL-CoFoundUE-Particulas.pdf` / `cartel-a4-campus-turia.pdf`) bajo luz interior. | Reconoce el QR en `< 1 s` sin reflejos y abre `https://www.cofoundue.es` directamente en el navegador móvil en `< 2 s`. | ☐ |
| **1.2** | Conectividad en **Wi-Fi UEV (`eduroam`)** vs **Datos Móviles (`4G/5G`)** | Abre `https://www.cofoundue.es` conectado a la Wi-Fi del campus (donde tendrá lugar el evento del Día 11) y repite con datos móviles. | La web, las fuentes y la conexión WebSocket/HTTPS con Firebase Auth y Firestore cargan sin bloqueos de cortafuegos corporativo. | ☐ |
| **1.3** | Tarjeta Open Graph en WhatsApp / LinkedIn / Instagram DM | Pega `https://www.cofoundue.es` en un chat de WhatsApp (espera 2 s a la previsualización). | Carga la miniatura `og-image.jpg` (`1200×630`), título oficial y descripción en español sin textos cortados. | ☐ |
| **1.4** | Consola limpia y certificación de **`sw.js v4`** en DevTools | En **Chrome PC**, abre `https://www.cofoundue.es`, pulsa `F12` y revisa:<br>1) Pestaña `Console` tras `Ctrl+Shift+R`.<br>2) `Application → Service Workers`.<br>3) `Application → Cache Storage → cofound-static-v4`. | 1) `0` errores rojos en consola y favicon nuevo visible en pestaña.<br>2) `sw.js` aparece **`activated and is running`**.<br>3) `cofound-static-v4` contiene exactamente los **7 recursos estáticos** (`CoFoundUE_logo.png`, `favicon.ico` y los 5 iconos de `/icons/`), sin errores `404`. | ☐ |

---

## Bloque 2 · Landing Page, Bilingüismo (`ES ↔ EN`), Redes Sociales y Textos Legales (5 pruebas)

| ID | Prueba | Pasos exactos | Resultado esperado | Estado |
| --- | --- | --- | --- | --- |
| **2.1** | Conmutación bilingüe instantánea (`ES ↔ EN`) | Pulsa el selector superior derecho `🌐 ES` → cambia a `🇬🇧 English`, recorre toda la página de arriba abajo y vuelve a `🇪🇸 Español`. | Hero, tarjeta de acceso, ecuaciones de campus, pasos de *Cómo funciona*, FAQ y Footer cambian al instante sin recargar la página ni mostrar claves crudas (`landing.xxx`). | ☐ |
| **2.2** | Tarjetas `2×2` (*Turia × Alameda*) y CTAs hacia registro | Revisa la sección de cruces entre facultades (*Fisioterapia/CAFD × Software*, *Biotecnología × ADE*, *Ingeniería/IOI × ADE*, *Diseño × Cualquier grado*) y pulsa **«Publicar algo así»**. | Realiza scroll suave hacia arriba, **conmuta automáticamente el formulario a «Crear Cuenta»** y enfoca el input de correo institucional. | ☐ |
| **2.3** | Acordeón de FAQ estudiantil y botón mostrar/ocultar contraseña (`👁️`) | Despliega y cierra las 4 preguntas frecuentes, pulsa el CTA hacia registro y comprueba el icono `👁️` al escribir una contraseña y al alternar entre *Iniciar Sesión* y *Crear Cuenta*. | Animaciones fluidas, sin desbordamientos en `375px` móvil, y visibilidad de contraseña funcionando de forma limpia. | ☐ |
| **2.4** | Iconos oficiales del Footer (**GitHub, Instagram y LinkedIn**) y contacto | Baja al footer y haz clic en los **3 iconos sociales** (`GitHub`, `Instagram` y `LinkedIn`), además de comprobar el enlace `cofoundue@gmail.com`. | Abren en pestaña nueva (`target="_blank"`, `noopener noreferrer`):<br>• `github.com/markusx5622/CoFound-UE`<br>• `instagram.com/cofoundue/`<br>• `linkedin.com/company/cofound-ue/`<br>Y se visualiza la dedicatoria comunitaria inferior. | ☐ |
| **2.5** | Páginas Legales (`LSSI + RGPD`) en `ES` y `EN` | Abre `/legal/aviso-legal`, `/legal/privacidad` y `/legal/cookies` desde el footer y alterna idioma `ES ↔ EN` en una de ellas. | Textos íntegros, mención explícita de independencia estudiantil respecto a la Universidad Europea, *Vercel Web Analytics* sin cookies invasivas y contacto legal correcto. | ☐ |

---

## Bloque 3 · Autenticación, Dominios UEV, Verificación de Email, Anti-Enumeración y Recuperación (10 pruebas)

*(Ejecutar usando **Chrome Incógnito para Cuenta B** y **Microsoft Edge para Cuenta C**).*

| ID | Prueba | Pasos exactos | Resultado esperado | Estado |
| --- | --- | --- | --- | --- |
| **3.1** | Bloqueo de dominios externos no universitarios | En **Crear Cuenta**, introduce `alumno@gmail.com`, contraseña `SmokeTest2026!`, marca la casilla legal y envía. | Rechazado en cliente antes de llamar a red con aviso claro de acceso exclusivo para correo institucional de la Universidad Europea (`@live.uem.es` / `@universidadeuropea.es`). | ☐ |
| **3.2** | Bloqueo de contraseña débil (`< 8` caracteres) | Escribe `tucorreo+smokeb@live.uem.es` y contraseña `1234567` (7 caracteres) → envía. | Bloqueado con mensaje localizado en español indicando longitud mínima de 8 caracteres. | ☐ |
| **3.3** | Casilla RGPD obligatoria en el alta | Introduce correo institucional válido y contraseña `SmokeTest2026!`, pero **deja sin marcar** la casilla de Privacidad y Aviso Legal → envía. | Bloqueado exigiendo aceptar expresamente la Política de Privacidad y el Aviso Legal. | ☐ |
| **3.4** | Registro real de **Cuenta B** y **Cuenta C** + Muro `ProtectedRoute` | Marca la casilla legal y crea **Cuenta B** (`+smokeb`) en Incógnito y **Cuenta C** (`+smokec`) en Edge. Luego escribe manualmente `/dashboard` en la barra de direcciones. | Muestra toast de cuenta creada y pantalla **«Verifica tu correo»**. Al forzar `/dashboard` (o cualquier ruta privada), `ProtectedRoute` **impide el acceso** hasta verificar el email. | ☐ |
| **3.5** | Pulsación prematura de «Ya lo he verificado» | Sin haber abierto todavía el enlace del correo recibido, pulsa **«Ya lo he verificado»** en Cuenta B. | Recarga el estado real de Firebase Auth, detecta `emailVerified === false`, lanza toast informativo y **mantiene el bloqueo**. | ☐ |
| **3.6** | Reenvío de correo con enfriamiento (*cooldown*) de `60s` | En la pantalla de verificación de Cuenta C, pulsa **«Reenviar correo de verificación»**. | Envía el email, muestra toast de confirmación y bloquea el botón con cuenta regresiva `60s, 59s...` para evitar abusos de cuota. | ☐ |
| **3.7** | Verificación real y entrada automática al recuperar foco | En tu bandeja `@live.uem.es` (revisa *Otros / Correo no deseado*), abre los enlaces de verificación de **Cuenta B** y **Cuenta C** y regresa a sus pestañas de CoFound UE. | Al recuperar el foco la pestaña (o pulsar *«Ya lo he verificado»*), fuerza `getIdToken(true)` para actualizar el claim `email_verified: true` y redirige automáticamente a `/dashboard`. | ☐ |
| **3.8** | Protección contra enumeración de usuarios en Login | En una sesión cerrada, intenta **Iniciar Sesión** con:<br>1) `usuario.inexistente.999@live.uem.es` + `ClaveErronea123`<br>2) Tu correo real + `ClaveErronea123` | **Ambos intentos devuelven exactamente el mismo mensaje genérico**, impidiendo averiguar si un alumno concreto está registrado o no. | ☐ |
| **3.9** | Flujo «¿Olvidaste tu contraseña?» | En **Iniciar Sesión**, pulsa *«¿Olvidaste tu contraseña?»*: prueba primero con `@gmail.com` (debe bloquearse) y después con `tucorreo+smokec@live.uem.es`. | Confirma el envío en español y llega el correo oficial de restablecimiento al buzón universitario. | ☐ |
| **3.10** | Persistencia de sesión en **Cuenta A** | En **Chrome normal**, inicia sesión con **Cuenta A**, cierra la pestaña y vuelve a abrir `https://www.cofoundue.es`. | Reconoce la sesión activa y verificada mostrando acceso directo al Dashboard sin pedir contraseña de nuevo. | ☐ |

---

## Bloque 4 · Guardián de Onboarding, Edición de Perfil y Privacidad RGPD (5 pruebas)

| ID | Prueba | Pasos exactos | Resultado esperado | Estado |
| --- | --- | --- | --- | --- |
| **4.1** | Banner de onboarding y bloqueo de acciones sin nombre (`Cuenta C` recién creada) | Con **Cuenta C** recién verificada (sin haber guardado `/perfil`):<br>1) Mira la parte superior de `/dashboard`.<br>2) Intenta entrar a publicar en `/dashboard/nuevo` o postularte a un proyecto. | 1) Aparece el banner **«Completa tu perfil en 20 segundos»**.<br>2) Tanto publicar como postularse sin nombre en el perfil **se bloquean con toast explicativo y redirigen a `/perfil`**. | ☐ |
| **4.2** | `InitialsAvatar`, sugerencias rápidas de skills y vista previa pública | En `/perfil`, prueba escribir un nombre con paréntesis/símbolos, añade habilidades tocando los **chips de sugerencias rápidas** y abre **«Ver mi perfil público»**. | El avatar genera iniciales limpias (solo letras), los chips agregan skills en 1 clic y el botón lleva a `/perfil/[uid]`. | ☐ |
| **4.3** | Guardado completo y persistencia de los 3 perfiles | Completa y guarda:<br>• **Cuenta A:** tu perfil real (Campus `Turia / Valencia`).<br>• **Cuenta B:** *Lucía Prueba Smoke*, *Grado en Diseño Digital*, Campus `Alameda`, bio y skills (`Figma`, `UI/UX`, `Branding`).<br>• **Cuenta C:** *Carlos Prueba Smoke*, *Grado en Marketing*, Campus `Turia / Valencia`, bio y skills (`SEO`, `Growth`). | Toast *«Perfil guardado correctamente»*; al pulsar `F5` todos los campos, biografía, campus y etiquetas persisten sin pérdida. | ☐ |
| **4.4** | Prevención de habilidades duplicadas, tope de `20` y borrado | En `/perfil` (**Cuenta B**), intenta volver a añadir `Figma` (con *Enter* y con botón *Añadir*), elimina una etiqueta con `×` y guarda. | No duplica habilidades existentes y respeta los límites de esquema (`≤ 20` skills de `≤ 40` caracteres). | ☐ |
| **4.5** | Auditoría RGPD en Perfil Público (`/perfil/[uid]`) | Con **Cuenta B**, abre el perfil público de **Cuenta A** (`/perfil/[uidA]`) e inspecciona el DOM / pestaña `Network`. | Se muestran nombre, titulación, campus, bio, skills y proyectos publicados, pero **jamás se almacena ni expone el correo electrónico** en `users/{uid}`. | ☐ |

---

## Bloque 5 · Publicación de Proyectos, Plantilla Estructurada y Límites de Seguridad (4 pruebas)

| ID | Prueba | Pasos exactos | Resultado esperado | Estado |
| --- | --- | --- | --- | --- |
| **5.1** | Validaciones de mínimos obligatorios | En **Cuenta A** → `/dashboard/nuevo`:<br>1) Título de 2 letras (`AB`) → *Publicar*.<br>2) Descripción `< 20` caracteres → *Publicar*.<br>3) Texto válido pero **0 perfiles buscados** → *Publicar*. | Los 3 envíos se detienen en interfaz con su respectivo toast claro en español sin generar escrituras ni errores en Firestore. | ☐ |
| **5.2** | Límites máximos sincronizados con `firestore.rules` | Verifica que el input de título topea en `100` chars, la descripción en `1500` chars, cada perfil en `40` chars, no admite perfiles duplicados y al intentar añadir un **11.º perfil** muestra *«Máximo 10 perfiles por proyecto»*. | Coherencia 1:1 entre la validación visual y `isValidProjectCore` en `firestore.rules`. | ☐ |
| **5.3** | Botón «Usar estructura recomendada» y publicación real | En **Cuenta A** (`/dashboard/nuevo`), pulsa **«Usar estructura recomendada»** con el campo vacío (y comprueba que si ya hay texto escrito avisa y **no lo sobrescribe**). Publica:<br>• **Título:** `[SMOKE TEST] Plataforma UEV Lanzamiento Día 11`<br>• **Categoría:** `Startup Real`<br>• **Perfiles:** `Diseño UI/UX`, `Marketing Digital`<br>• **Descripción:** los 4 bloques rellenos (`> 80` chars). | Se publica con éxito, redirige y aparece en primera posición de `/dashboard` con fecha relativa y tu nombre de creador. | ☐ |
| **5.4** | Detalle de proyecto, botón «Compartir» y autoría | Entra en `/dashboard/proyecto/[id]`, pulsa **«Compartir»** y haz clic en el nombre del creador. | En escritorio copia la URL al portapapeles con toast de éxito (en móvil abre el *Share Sheet* nativo del sistema) y el nombre enlaza a `/perfil/[uidA]`. | ☐ |

---

## Bloque 6 · Exploración del Tablón, Filtros, Paginación (`12/pág.`), Bilingüismo y Traducción (5 pruebas)

| ID | Prueba | Pasos exactos | Resultado esperado | Estado |
| --- | --- | --- | --- | --- |
| **6.1** | Buscador instantáneo, botón `✕`, contador y «Ocultar ejemplos» | En **Cuenta B** (`/dashboard`):<br>1) Busca `SMOKE TEST`, `UI/UX` y el nombre de `Cuenta A`.<br>2) Limpia con el icono `✕`.<br>3) Activa **«Ocultar ejemplos»**. | Filtra al vuelo por título, descripción, perfil y autor; la `✕` resetea el texto; **«Ocultar ejemplos»** oculta los 6 proyectos `demo-*` dejando únicamente los proyectos reales y actualizando el contador. | ☐ |
| **6.2** | Filtros combinados, estado vacío y traducción nativa `Capa 1` | Filtra por categoría `TFG` + texto `SMOKE TEST` → verifica estado vacío y pulsa **«Limpiar filtros»**. Después cambia el idioma del Navbar a **`EN`** y busca `Flutter` o `fatigue`. | *«Limpiar filtros»* restaura toda la vista; en modo `EN` toda la interfaz y los **6 proyectos de ejemplo** cambian a inglés natural y son encontrables en inglés. | ☐ |
| **6.3** | Traducción asistida bajo demanda en proyectos reales (`Capa 2`) | Con **Cuenta B** en idioma `EN` (o `ES`), entra al proyecto real `[SMOKE TEST]` de `Cuenta A` y pulsa **«Translate / Traducir»**. | Abre Google Translate en pestaña nueva con el título y descripción del proyecto precargados hacia el idioma activo. En proyectos `demo-*` este botón no aparece porque ya tienen traducción nativa. | ☐ |
| **6.4** | Paginación por lotes (`PROJECTS_PER_PAGE = 12`) | Comprueba en `/dashboard` la carga inicial de hasta `12` tarjetas ordenadas por `createdAt desc` (y el botón **«Cargar más proyectos»** si hay más de 12 documentos en colección). | Carga rápida y acotada en lecturas de Firestore *(teniendo presente que el buscador filtra sobre los proyectos cargados en vista)*. | ☐ |
| **6.5** | Carga con `ProjectSkeleton` sin saltos visuales (*CLS*) | Recarga `/dashboard` con `F5`. | Muestra las tarjetas esqueleto animadas manteniendo la rejilla estable hasta pintar los datos. | ☐ |

---

## Bloque 7 · Ciclo Cruzado de Postulaciones a 3 Bandas (`Cuenta A ↔ B ↔ C`) (7 pruebas)

*(Mantener visibles las sesiones de **Cuenta A**, **Cuenta B** y **Cuenta C**).*

| ID | Prueba | Pasos exactos | Resultado esperado | Estado |
| --- | --- | --- | --- | --- |
| **7.1** | Vista propia del fundador (`Cuenta A`) | Con **Cuenta A**, abre el detalle de `[SMOKE TEST]`. | No muestra botón *Postularme*; en su lugar ofrece acceso directo a **«Editar proyecto»**. | ☐ |
| **7.2** | Postulación con perfil + nota inicial (`Cuenta B`) y badges en vivo | Con **Cuenta B**, abre `[SMOKE TEST]` → **«Postularme»** → selecciona `Diseño UI/UX`, añade una breve presentación de 2 líneas y envía. Observa el Navbar de **Cuenta A** sin recargar. | En **B**: se crea `applications/<projectId>_<uidB>`, se envía el batch con el primer mensaje de chat y aparece `toast.success` *(si fallase el envío de la nota por red, el nuevo control muestra `toast.warning` explícito sin perder la postulación)*; la vista pasa a **«Ya postulado»** + **«Abrir chat»**. En **A**: suben a `1` en tiempo real los badges de *Mis Proyectos* y *Mensajes*. | ☐ |
| **7.3** | Inmunidad frente a duplicados (`projectId_uid`) | Con **Cuenta B**, recarga con `F5` la ficha del proyecto. | Permanece como **«Ya postulado»** con enlace al chat; tanto la UI como `firestore.rules` impiden duplicar candidaturas. | ☐ |
| **7.4** | Segunda candidatura (`Cuenta C`) y subida de contador a `2` | Con **Cuenta C** (Edge), abre `[SMOKE TEST]` y envía candidatura. Mira el Navbar de **Cuenta A**. | El badge rojo de *Mis Proyectos* en **Cuenta A** sube automáticamente de **`1` a `2`**. | ☐ |
| **7.5** | *Mis Postulaciones* y modal de retirada (`ConfirmModal` + `Escape`) | En **Cuenta B** y **Cuenta C**, abre `/dashboard/mis-postulaciones`. Pulsa **«Retirar»** sobre una postulación pendiente, prueba cerrarlo con la tecla **`Escape`** (o *Cancelar*). *(Opcional: confirma retirar en C y vuelve a postularte para validar el ciclo completo de borrado y recreación).* | Se muestran fecha localizada, estado amarillo **«Pendiente»**, botón **«Chat»** y modal oscuro propio `ConfirmModal` accesible por teclado (nunca `window.confirm` nativo). | ☐ |
| **7.6** | Gestión de *Postulaciones Recibidas* y ficha modal del candidato (`Cuenta A`) | En **Cuenta A**, entra en `/dashboard/mis-proyectos` → tabla *Postulaciones Recibidas* → pulsa el botón de perfil sobre *Lucía Prueba Smoke (B)* y luego ciérralo con **`Escape`**. | El modal muestra avatar de iniciales, titulación, campus `Alameda`, bio y etiquetas (`Figma`, `UI/UX`, `Branding`), y cierra limpiamente con `Escape` o la `×`. | ☐ |
| **7.7** | Resolución de candidaturas: Aceptar a `B` y Rechazar a `C` *(coordinar tras 8.2)* | **Importante:** realiza primero los pasos **8.1 a 8.5** para tener mensajes previos en ambos chats; después vuelve a *Mis Proyectos* en **Cuenta A**, **Acepta (`✓`) a `B`** y **Rechaza (`✕`) a `C`**. | El contador de pendientes en *Mis Proyectos* de **A** baja a `0` (desaparece); en **B** pasa a verde **«Aceptada»** y en **C** pasa a rojo **«Rechazada»** (desapareciendo además el botón *Retirar*). | ☐ |

---

## Bloque 8 · Chat 1 a 1 en Tiempo Real, Estabilidad Sin Carreras, No Leídos y Modo Solo Lectura (8 pruebas)

| ID | Prueba | Pasos exactos | Resultado esperado | Estado |
| --- | --- | --- | --- | --- |
| **8.1** | Deep-Link directo a conversación (`?chat=...`) | Desde *Mis Postulaciones* en **Cuenta B**, pulsa **«Chat»**. | Abre `/dashboard/mensajes?chat=<projectId>_<uidB>` con la conversación de `Cuenta A` ya seleccionada y el historial con tu nota inicial cargado. | ☐ |
| **8.2** | Envío de mensaje de `Cuenta C → A` (estando aún pendiente) | En **Cuenta C** (`/dashboard/mensajes`), abre la conversación con `A` y envía: *«Hola, soy Carlos de Marketing, ¿os encaja perfil de Growth?»*. | Mensaje entregado en tiempo real; **Cuenta A** refleja conversación no leída en el badge del Navbar. | ☐ |
| **8.3** | Envío de `Cuenta B → A` y acumulación de no leídos (`2`) | Sin que `A` haya entrado aún en `/dashboard/mensajes`, envía un segundo mensaje desde **Cuenta B**. | El contador rojo sobre *Mensajes* en el Navbar de **Cuenta A** marca **`2`** conversaciones con mensajes nuevos. | ☐ |
| **8.4** | Indicador por conversación y marcado automático de lectura | Con **Cuenta A**, entra en `/dashboard/mensajes`: verifica el punto rojo en las filas de *Lucía (`B`)* y *Carlos (`C`)*. Abre primero *Lucía* y después *Carlos*. | Al seleccionar *Lucía* se actualiza `lastReadByCreator` y el contador baja de **`2` a `1`**; al abrir *Carlos* baja a **`0`** y desaparece del Navbar. | ☐ |
| **8.5** | Respuesta `A → B` sin auto-notificación | Con **Cuenta A**, envía un mensaje de bienvenida a *Lucía (`B`)*. | **A** no genera punto rojo para sí misma; **B** recibe el mensaje al instante en pantalla (y badge si estaba en otra vista). | ☐ |
| **8.6** | **Prueba Crítica de Regla de Negocio:** Bloqueo de chat al rechazar a `C` | Ejecuta el paso **7.7** (**Aceptar a `B`** y **Rechazar a `C`**) y vuelve al chat `A ↔ C` tanto en **Cuenta A** como en **Cuenta C**. | El historial previo permanece visible para consulta, pero el formulario de envío desaparece y muestra: *«Esta candidatura fue rechazada. El chat permanece en modo de solo lectura.»* (`firestore.rules` bloquea también cualquier `create` en `messages` y actualización de `lastMessageAt`). El chat `A ↔ B` continúa 100 % operativo. | ☐ |
| **8.7** | Detalles de UX en chat activo (`A ↔ B`) | En el chat `A ↔ B`: comprueba hora `HH:mm`, insignia verde `Aceptada`, clic en el título del proyecto, botón *«Ver Perfil»*, bloqueo de mensaje compuesto solo por espacios y límite `maxLength=1000`. | Todos los enlaces navegan sin error y el botón de enviar permanece deshabilitado con cadenas vacías o espacios. | ☐ |
| **8.8** | **Prueba de Estabilidad React/Firestore (`Fix #6`):** Cambio `ES ↔ EN` en vivo dentro de *Mensajes* | Con **Cuenta A** dentro de `/dashboard/mensajes` (teniendo los 2 chats cargados), conmuta el idioma `ES → EN → ES` rápidamente mientras **Cuenta B** envía un mensaje. | Gracias a la memoización de `LanguageContext` y al control secuencial `latestRunId` / `isCancelled`, la lista de conversaciones mantiene el orden exacto sin parpadeos, sin pérdida de mensajes ni errores en consola. | ☐ |

---

## Bloque 9 · Edición de Proyecto y Protección Anti-Sabotaje `IDOR` (2 pruebas)

| ID | Prueba | Pasos exactos | Resultado esperado | Estado |
| --- | --- | --- | --- | --- |
| **9.1** | Intento de edición no autorizada por URL (`IDOR`) | Copia `/dashboard/proyecto/[id]/editar` del proyecto de `A` y ábrelo en el navegador de **Cuenta B** o **Cuenta C**. | Bloquea el acceso con toast *«No tienes permiso para editar este proyecto»*, redirige a `/dashboard` y `firestore.rules` impide cualquier `update` ajeno. | ☐ |
| **9.2** | Edición legítima por el fundador (`Cuenta A`) | En **Cuenta A** → *Mis Proyectos* → icono editar (`✏️`): añade el perfil `Full Stack`, agrega `(Validado)` al título y guarda. | Muestra toast *«Proyecto actualizado correctamente»*, conserva intacto su `createdAt` original y refleja los cambios en `/dashboard` y en la ficha de detalle. | ☐ |

---

## Bloque 10 · Experiencia PWA Móvil Instalada y Degradación Offline con `sw.js v4` (6 pruebas)

*(Ejecutar en **móvil físico real** — Safari en iOS o Chrome en Android).*

| ID | Prueba | Pasos exactos | Resultado esperado | Estado |
| --- | --- | --- | --- | --- |
| **10.1** | Aparición automática de `PwaInstallPrompt` (`3.5s`) | Entra desde el navegador móvil en `https://www.cofoundue.es`, inicia sesión con **Cuenta B** y accede a `/dashboard`. Espera `4 s`. | Se muestra la tarjeta **«Instala CoFound UE en tu móvil»** con las instrucciones específicas de tu plataforma (`iPhone Safari` o `Android Chrome`) seleccionadas automáticamente. | ☐ |
| **10.2** | Reapertura manual desde el menú móvil (`☰`) | Pulsa *«Ahora no»*, despliega el menú hamburguesa `☰` y toca **«Instalar App en tu móvil»**. | El asistente de instalación se abre de nuevo bajo demanda en cualquier momento. | ☐ |
| **10.3** | Instalación real e icono de pantalla de inicio (`?v=2`) | Completa la instalación en la pantalla de inicio del teléfono (en Android mediante el prompt nativo o menú `⋮`; en iOS con *Compartir → Añadir a pantalla de inicio*). | El acceso directo se llama **«CoFound UE»** y luce el icono oficial rojo/oscuro de alta resolución perfectamente encuadrado sin bordes blancos. | ☐ |
| **10.4** | Arranque en modo `standalone` | Abre la app desde el icono recién instalado en tu pantalla de inicio y despliega el menú `☰`. | Abre a **pantalla completa** sin barra del navegador, entra directo en `/dashboard` manteniendo la sesión y **oculta automáticamente** la opción *«Instalar App»*. | ☐ |
| **10.5** | Ergonomía táctil y teclado virtual en el chat móvil (`375px`) | En la PWA móvil, entra en *Mensajes*, abre el chat con `Cuenta A`, despliega el teclado para enviar un mensaje, usa `← Volver` y recorre `/dashboard` y `/perfil`. | Botones táctiles cómodos (`≥ 44px`), el teclado virtual no oculta el input de escritura y **no existe scroll horizontal** en ninguna pantalla. | ☐ |
| **10.6** | Prueba real de **Modo Avión** (Fallback Offline `sw.js v4`) | Activa el **Modo Avión** en el móvil, cierra por completo la PWA y vuelve a abrirla (o fuerza recarga). Luego desactiva el Modo Avión y pulsa **«Reintentar conexión»**. | `sw.js v4` intercepta el fallo de red y renderiza la pantalla corporativa oscura **«Sin conexión a Internet · CoFound UE»** con el logo precacheado; al pulsar *Reintentar conexión* con red activa, recupera `/dashboard` al instante. | ☐ |

---

## Bloque 11 · Telemetría `client_errors`, Frontera de Errores y Estado en Plan Spark (3 pruebas)

| ID | Prueba | Pasos exactos | Resultado esperado | Estado |
| --- | --- | --- | --- | --- |
| **11.1** | Ausencia de errores y de índices faltantes tras todo el flujo | Revisa `F12 → Console` en **Cuenta A**, **Cuenta B** y **Cuenta C** tras completar los Bloques 1–10. | `0` excepciones no controladas y `0` errores `failed-precondition` por índices compuestos faltantes en Firestore. | ☐ |
| **11.2** | Colección `client_errors` limpia en producción | Abre [Firebase Console → Firestore → `client_errors`](https://console.firebase.google.com/project/cofound-ue/firestore). | `0` documentos generados por el recorrido normal de uso. | ☐ |
| **11.3** | Verificación operativa de privacidad y retención en Plan Spark | Verifica en código/consola que `reportClientError` redacta cualquier correo como `[email-redacted]` y sella `expiresAt` a `+30 días`. | Cumplimiento verificado. *(Nota operativa real: dado que `cofound-ue` opera actualmente en el **plan gratuito Spark**, el purgado automático TTL en segundo plano de Google Cloud requiere activar facturación Blaze; si algún día apareciesen documentos de diagnóstico, se limpian manualmente en consola o activando TTL al pasar a Blaze).* | ☐ |

---

## Bloque 12 · Seguridad Destructiva (`SEC-02`), Cascadas y Limpieza Total Pre-Lanzamiento (5 pruebas)

> **Propósito doble:** Certifica la reautenticación obligatoria antes de borrar cuentas y **elimina el 100 % de los datos de prueba**, dejando producción limpia para el Día 11 *(ejecutar siempre con conexión estable)*.

| ID | Prueba | Pasos exactos | Resultado esperado | Estado |
| --- | --- | --- | --- | --- |
| **12.1** | Bloqueo de baja de cuenta con contraseña **INCORRECTA** (`Cuenta C`) | En **Cuenta C** → `/perfil` → baja hasta la zona de peligro → **«Eliminar mi cuenta»** → escribe `ClaveFalsa999` → confirma. | Falla en la reautenticación previa con toast *«La contraseña introducida no es correcta...»*. Recarga la página y verifica que **ni el perfil ni las postulaciones de `C` han sido tocados**. | ☐ |
| **12.2** | Baja definitiva en cascada RGPD de **Cuenta C** | Repite **«Eliminar mi cuenta»** en **Cuenta C** introduciendo su contraseña real (`SmokeTest2026!`) y confirma. | Elimina sus mensajes, su postulación rechazada, su perfil `users/{uidC}` y su registro en Firebase Auth, redirigiendo a `/` con toast de confirmación. | ☐ |
| **12.3** | Baja definitiva en cascada RGPD de **Cuenta B** | En **Cuenta B** (desde el PC; después cierra y desinstala o limpia la PWA de prueba si usaste `+smokeb`), ejecuta **«Eliminar mi cuenta»** con su contraseña real. | Borra todos sus mensajes con `A`, su postulación aceptada, `users/{uidB}` y su usuario en Firebase Auth. En **Cuenta A** desaparecen automáticamente la conversación y la candidatura de `B`. | ☐ |
| **12.4** | Borrado con `ConfirmModal` propio del Proyecto `[SMOKE TEST]` (`Cuenta A`) | En **Cuenta A** → `/dashboard/mis-proyectos` → pulsa `🗑️` en `[SMOKE TEST]`: comprueba primero *Cancelar* / tecla `Escape` (no borra) y luego confirma **«Sí, eliminar proyecto»**. | Muestra toast *«Proyecto y postulaciones eliminadas correctamente»* y el proyecto desaparece tanto de *Mis Proyectos* como de `/dashboard`. | ☐ |
| **12.5** | Auditoría final de limpieza en Firebase Console | Revisa [Authentication → Users](https://console.firebase.google.com/project/cofound-ue/authentication/users) y [Firestore Database](https://console.firebase.google.com/project/cofound-ue/firestore). | Las cuentas `+smokeb` y `+smokec` **no existen** en Auth ni en `users`; no quedan proyectos `[SMOKE TEST]` ni documentos huérfanos en `applications`. | ☐ |

---

## Parte III · Verificación del Escaparate Oficial (`demo-cofound-ue`) (3 pruebas)

Los 6 proyectos demostrativos y el perfil institucional de ejemplos sirven para que los primeros alumnos que entren el Día 11 vean un tablón vivo, estructurado y multigrado (Turia × Alameda):

| ID | Prueba del Escaparate Oficial | Resultado esperado | Estado |
| --- | --- | --- | --- |
| **D.1** | Inspección de tarjeta y detalle de un proyecto `demo-*` | Muestra insignia `Ejemplo` y botón *«Ver Proyecto de Ejemplo»*; dentro muestra descripción estructurada en 4 apartados, aviso de referencia y CTA **«Publicar mi propia idea»** hacia `/dashboard/nuevo` (sin botón *Postularme*, bloqueado además en `firestore.rules`). | ☐ |
| **D.2** | Perfil oficial `/perfil/demo-cofound-ue` | Renderiza el **logo oficial de CoFound UE**, insignia **«Cuenta Oficial · Ejemplos»**, biografía curada, etiquetas limpias y listado de los 6 proyectos demostrativos. | ☐ |
| **D.3** | Traducción íntegra en modo `EN` (`Capa 1`) | Al cambiar a **`EN`**, el perfil `CoFound UE Team` y los 6 proyectos de ejemplo se leen en inglés natural sin mezclar idiomas. | ☐ |

---

## Parte IV · Checklist de Última Hora (30 Minutos Antes del Evento del Día 11) y Acta Final

### Checklist T-30 min en el Aula / Stand del Evento (Día 11)
- [ ] **1. Cuota de correos despejada:** No ejecutar pruebas masivas de reenvío de emails en las 2 horas previas al evento para tener el 100 % de la cuota gratuita diaria de envío de verificaciones de Firebase Auth disponible para los asistentes reales.
- [ ] **2. Escaneo en vivo desde proyector / cartel:** Probar 1 escaneo real del QR proyectado en pantalla (`16:9`) o del cartel físico `A4/A3` desde la última fila del aula para confirmar contraste y lectura inmediata.
- [ ] **3. Estado limpio del tablón:** Entrar con tu cuenta real a `/dashboard` y confirmar que solo están los proyectos reales legítimos + los 6 ejemplos oficiales (`0` proyectos `[SMOKE TEST]`).
- [ ] **4. Avisar del filtro de Spam de Microsoft 365 UEV:** Recordar verbalmente en los 15 segundos de pitch que, al registrarse con `@live.uem.es`, si el correo de verificación tarda más de 10 segundos miren la pestaña **«Otros»** o **«Correo no deseado»** de Outlook.
- [ ] **5. Enlace directo de respaldo visible:** Tener visible `cofoundue.es` escrito en grande para quien tenga la cámara dañada o prefiera entrar desde portátil.

---

### Clasificación de Severidad y Registro de Incidencias
| Severidad | Definición | Regla de decisión Día 11 |
| --- | --- | --- |
| **P0 · Bloqueante** | Impide registrarse, recibir/verificar email, publicar, postularse, chatear o compromete privacidad/seguridad. | **NO-GO.** Corrección y redespliegue obligatorios antes de abrir puertas. |
| **P1 · Mayor** | Fallo funcional relevante en flujo secundario, rotura visual en móvil (`375px`) o error confuso al usuario. | Corregir antes del Día 11. |
| **P2 · Menor** | Fricción puntual con alternativa evidente y sin pérdida de datos. | Corregir si requiere `< 20 min` y no toca reglas críticas; si no, posponer a `v1.1`. |
| **P3 · Cosmético** | Detalle estético mínimo sin impacto funcional. | Registrar para `v1.1` post-lanzamiento. |

```text
ID Incidencia: BUG-___
Prueba asociada: [ej. 8.6 / 10.6]
Severidad: [P0 / P1 / P2 / P3]
Dispositivo / Navegador / Red: [ej. iPhone 15 · Safari PWA · Wi-Fi eduroam]
Cuenta: [Cuenta A / B / C]
Pasos reproducidos: ...
Resultado esperado vs. obtenido: ...
```

---

### Acta Oficial de Certificación Pre-Lanzamiento (Día 11)
- **Fecha y hora de ejecución:** `____ / 12 / 2026 — ____:____ h`
- **Commit certificado en `main`:** `____________________`
- **Verificaciones automáticas pre-vuelo (Parte I):** `62 / 62 PASS` ✅
- **Pruebas manuales superadas (Bloques 1–12 + Escaparate Oficial):** `____ / 67`
- **Incidencias abiertas:** `P0: ___` *(debe ser 0)* · `P1: ___` *(debe ser 0)* · `P2: ___` · `P3: ___`
- **Service Worker `cofound-static-v4` activo y modo offline verificado en móvil (`1.4` y `10.6`):** `[ ] SÍ`
- **QR físico impreso verificado en iOS y Android bajo luz real (`1.1`):** `[ ] SÍ`
- **Limpieza total post-test auditada en Firebase Auth y Firestore (`12.5`):** `[ ] SÍ`
- **DECISIÓN FINAL DE LANZAMIENTO DÍA 11:** `[ ] GO — APTA PARA LANZAMIENTO OFICIAL` · `[ ] NO-GO — REQUIERE CORRECCIÓN P0/P1`
