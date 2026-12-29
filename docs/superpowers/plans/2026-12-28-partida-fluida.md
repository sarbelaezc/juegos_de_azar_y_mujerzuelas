# Partida más fluida Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Encabezado compacto durante la partida, tarjeta de Impostor que no delata el rol y reparto sin controles a la vista.

**Architecture:** Solo plantillas y un `computed` por página. Cada página conserva una única instancia de `app-how-to-play` y cambia clases según la etapa. La lista del reparto pasa a un `<details>` nativo.

**Tech Stack:** Angular (signals, plantillas), Tailwind, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-28-partida-fluida-design.md`

## Global Constraints

- El orden se sigue pudiendo cambiar durante el reparto; eliminar a alguien invalida los roles.
- Se conservan el foco al cambiar de etapa (`data-stage-focus`), WCAG 2.2 AA en ambos temas y 320 px sin desplazamiento horizontal.
- Textos exactos: «Pásale el celular a», «Cambiar orden o jugadores», «¿Cómo se juega?».
- No cambian las reglas ni `impostor-game.ts` / `charadas-game.ts`.
- Comandos en local: `PW_CHANNEL=msedge` para Playwright.

## Review Focus

- El rol se nota porque la tarjeta crece distinto: a 320 px mide lo mismo para impostor y no impostor (Task 2).
- La lista queda abierta y el siguiente jugador la encuentra desplegada: se cierra al pasar (Task 3).
- Nombre muy largo sin espacios a 320 px: se parte, sin desplazamiento horizontal (Task 3).
- Volver a la configuración desde la partida: regresa el encabezado completo (Task 1).

---

### Task 1: Encabezado compacto durante la partida

**Files:**
- Modify: `src/app/features/charadas/charadas.{ts,html}`, `src/app/features/impostor/impostor.{ts,html}`
- Test: `src/app/features/charadas/charadas.spec.ts`, `src/app/features/impostor/impostor.spec.ts`

**Interfaces:**
- Produces: `protected readonly compact: Signal<boolean>` en `Charadas` (`stage() !== 'setup'`) y en `Impostor` (etapa distinta de `count`, `names`, `players`; reutiliza `setupStages`).

- [ ] **Step 1: Pruebas que fallan.** En cada spec, `'shows a compact heading while playing'`: al configurar existe el texto de la descripción («Actúa la palabra sin hablar» / «Todos reciben una palabra secreta»); tras `Empezar a jugar` / `Repartir roles` ese texto no está, `h1` sigue siendo «Charadas» / «Impostor» y hay un botón «¿Cómo se juega?». Charadas: tras «Cambiar dificultad» la descripción vuelve.
- [ ] **Step 2:** `npm test -- --watch=false` → fallan las dos nuevas.
- [ ] **Step 3: Implementar.** Con `compact()`: ícono, antetítulo y descripción fuera (`@if`); `h1` (mismo `id`) pasa a `text-2xl`; `h1` y `app-how-to-play` comparten una fila `flex flex-wrap items-center justify-between gap-x-3`; la `section` usa `justify-start py-4` en vez de `justify-center py-8 sm:py-16`. `app-how-to-play` no se duplica ni se mueve dentro de un `@if`.
- [ ] **Step 4:** `npm test -- --watch=false` → todo pasa.
- [ ] **Step 5:** Commit `feat: compactar el encabezado durante la partida`.

### Task 2: La tarjeta no delata al impostor

**Files:**
- Modify: `src/app/features/impostor/stages/reveal/impostor-reveal.html`
- Create: `e2e/game-flow.e2e.ts`

- [ ] **Step 1: Prueba que falla.** `'la tarjeta se ve igual para el impostor y los demás a 320px'`: con 4 jugadores, mantener presionada la tarjeta de cada uno y guardar `backgroundColor` de `.flip-card-back`, `color` de su `h2` y alto de `[data-testid="impostor-card"]`; las cuatro mediciones son iguales. Se ejecuta en tema claro y oscuro.
- [ ] **Step 2:** `npm run build; npx playwright test game-flow` → FAIL (fondo distinto).
- [ ] **Step 3: Implementar.** Reverso siempre `bg-amber-50`; rótulos `text-accent-dark`, el resto `text-ink`, para ambos roles (sin clases `red-*`). Ambas caras con la misma altura mínima, suficiente para la tarjeta del impostor a 320 px (partir de `min-h-80`).
- [ ] **Step 4:** Repetir el comando → PASS.
- [ ] **Step 5:** Commit `fix: que la tarjeta no delate al impostor`.

### Task 3: Reparto despejado

**Files:**
- Modify: `src/app/features/impostor/stages/reveal/impostor-reveal.html`
- Test: `src/app/features/impostor/impostor.spec.ts`, `e2e/game-flow.e2e.ts`

- [ ] **Step 1: Pruebas que fallan.** Unitaria `'keeps the order list folded during the deal'`: tras `Repartir roles` el anverso contiene «Pásale el celular a» y `[data-testid="current-player-name"]`; existe `details` con `open === false`, `summary` «Cambiar orden o jugadores» y dentro `section[aria-labelledby="reveal-order-title"]`. E2E `'la lista se cierra al pasar al siguiente'`: abrir el `summary`, pulsar «Siguiente participante», el botón «Mover a Ana hacia arriba» está oculto. E2E `'un nombre largo no desborda a 320px'`: primer jugador `'M'.repeat(40)` (o el máximo del campo); `document.documentElement.scrollWidth <= 320`.
- [ ] **Step 2:** `npm test -- --watch=false` y `npx playwright test game-flow` → fallan.
- [ ] **Step 3: Implementar.** Arriba solo «Jugador N de M» (conserva `data-stage-focus`). Anverso: «Pásale el celular a», nombre en `h2` grande con `break-words` y `data-testid="current-player-name"`, y «Mantén presionada la tarjeta para ver tu rol.». La `section` actual va sin cambios dentro de `<details #order>` con `summary` de al menos 44 px. El botón de avanzar hace `order.open = false; game.passToNextPlayer()`.
- [ ] **Step 4:** Ambos comandos → PASS, incluidas las pruebas existentes de reordenar y eliminar.
- [ ] **Step 5:** Commit `feat: despejar la pantalla de reparto`.

### Task 4: README y capturas

**Files:**
- Modify: `README.md`, `e2e/__screenshots__/*-win32.png`

- [ ] **Step 1:** README: en el comportamiento que se conserva, anotar encabezado compacto, tarjeta idéntica para ambos roles y lista plegada; en pruebas, `game-flow.e2e.ts`.
- [ ] **Step 2:** `npx playwright test visual --update-snapshots=all`; revisar que solo cambien las pantallas de partida.
- [ ] **Step 3:** `npm run verify` → exit 0.
- [ ] **Step 4:** Commit `test: actualizar capturas y README`.

Las capturas de Linux se regeneran con el CI al abrir la PR, que necesita permiso aparte.
