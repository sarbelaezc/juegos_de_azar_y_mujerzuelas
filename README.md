# Juegos de reunión

Aplicación web estática para jugar charadas e impostor en reuniones con familia o amigos. Los
juegos están pensados para usarse desde un solo dispositivo y no requieren cuentas, backend ni
servidores propios.

## Tecnologías

- Angular 22 y TypeScript, con service worker para funcionar como PWA (instalable y sin
  conexión).
- Tailwind CSS 4.
- Vitest para las pruebas unitarias y Playwright con AXE para las pruebas end-to-end.
- npm y Angular CLI.
- Netlify para el despliegue estático opcional.

## Requisitos

- Node.js 22.22.3 o posterior dentro de la versión 22, 24.15.0 o posterior dentro de la 24, o 26
  o posterior.
- npm, incluido con Node.js.
- Git para clonar el repositorio y contribuir.

## Ejecutar en local

Clona el repositorio, entra en su carpeta e instala las versiones exactas guardadas en el lockfile:

```bash
git clone git@github.com:sarbelaezc/juegos_de_azar_y_mujerzuelas.git
cd juegos_de_azar_y_mujerzuelas
npm ci
npm start
```

Abre <http://localhost:4200/>. Angular mantiene el servidor de desarrollo activo y actualiza la
aplicación al guardar cambios. Para detenerlo, usa `Ctrl+C` en la terminal.

## Compilar y ejecutar pruebas

```bash
# Compilación optimizada de producción
npm run build

# Pruebas unitarias una vez, sin modo interactivo
npm test -- --watch=false
```

La compilación de producción se genera en `dist/juegos-de-reunion/browser/`, que es la carpeta
que debe publicarse en el hosting. Las pruebas unitarias usan Vitest y viven junto al código que
prueban (`*.spec.ts`): las de interfaz de cada pantalla (`<juego>.spec.ts`), las de las reglas
puras (`<juego>-rules.spec.ts`), las del servicio de partida cuando hace falta
(`<juego>-game.spec.ts`) y las de `shared/`.

Durante el desarrollo también puedes ejecutar:

```bash
# Compilar en modo desarrollo cada vez que cambien los archivos
npm run watch

# Ejecutar las pruebas en modo interactivo
npm test
```

### Pruebas end-to-end

Las pruebas de `e2e/` (Playwright) abren el build de producción en un navegador real, servido como
lo hace Netlify: con las cabeceras de `netlify.toml` y el contenido que Netlify inyecta en
`index.html` (`e2e/serve.mjs`). Revisan lo que las pruebas unitarias no pueden ver porque no
cargan el CSS ni el service worker:

- **Accesibilidad** (`accessibility.e2e.ts`): AXE con WCAG 2.2 AA, sin desplazamiento horizontal,
  estilos cargados y sin bloqueos de la CSP, en cada pantalla a 320, 375, 768 y 1280 px,
  en tema claro y oscuro.
- **Uso sin conexión** (`offline.e2e.ts`): el service worker se instala y las rutas cargan sin red.
- **Regresión visual** (`visual.e2e.ts`): cada pantalla se compara con su captura de referencia en
  `e2e/__screenshots__/`, con el azar fijado para que sean reproducibles.
- **Navegación** (`navigation.e2e.ts`): cada página tiene su título y, al cambiar de página, el
  foco va al título de la nueva; la primera carga no mueve el foco.
- **Tema** (`theme.e2e.ts`): sigue al dispositivo, el botón lo cambia y la elección se conserva.
- **Reglas y compartir** (`help-share.e2e.ts`): el diálogo de reglas es accesible y conserva la
  partida, y el enlace se copia cuando no hay menú de compartir.
- **Partida** (`game-flow.e2e.ts`): a 320 px, la tarjeta de Impostor se ve igual para ambos
  roles, las palabras y los nombres largos no la desbordan (tampoco con el texto del navegador al
  150 % a 360 px), la lista del reparto se cierra al pasar al siguiente jugador y un doble clic no
  salta a nadie.
- **Salir de la partida** (`leave-game.e2e.ts`): el enlace, «atrás» y recargar piden confirmación
  solo con una partida en curso, y quedarse conserva la partida y el historial.
- **Alojamiento** (`hosting.e2e.ts`): caché de un año solo para los archivos con hash y
  `robots.txt` servido como texto.

```bash
npm run build                 # las pruebas usan dist/, compila antes
npm run e2e                   # usa el Chromium de Playwright (npx playwright install chromium)
PW_CHANNEL=msedge npm run e2e # o un navegador ya instalado, sin descargar nada
```

Hay una captura de referencia por sistema operativo (`-win32`, `-linux`), porque las fuentes se
dibujan distinto en cada uno; el CI usa las de Linux. Si cambias el aspecto a propósito:

1. Actualiza las de tu sistema con `npm run e2e:update` y revisa las imágenes nuevas.
2. Para las de Linux, sube tu rama y lanza el workflow **CI** a mano sobre ella (pestaña
   **Actions** → **CI** → **Run workflow**); también corre en la PR hacia `main`. El job de E2E
   fallará y dejará el artefacto `playwright` con las capturas nuevas en
   `e2e/__screenshots__/`. Revísalas y agrégalas al repositorio.

## Estructura del proyecto

```text
.
├── .github/
│   └── copilot-instructions.md       # Convenciones de desarrollo
├── netlify.toml                      # Compilación, publicación, rutas SPA y cabeceras
├── ngsw-config.json                  # Qué guarda el service worker para usar sin conexión
├── e2e/                              # Pruebas en navegador (Playwright) y capturas
├── playwright.config.ts              # Configuración de las pruebas end-to-end
├── scripts/
│   └── ngsw-index-sin-hash.mjs       # Tras el build: uso sin conexión en Netlify
├── public/
│   ├── favicon.svg                   # Ícono del sitio, servido también en Netlify
│   ├── icons/                        # Íconos de la PWA
│   ├── manifest.webmanifest          # Datos para instalar la aplicación
│   ├── robots.txt                    # Permite indexar el sitio
│   ├── theme.js                      # Aplica el tema antes de dibujar la página
│   └── og-image.png                  # Imagen de vista previa al compartir el enlace
└── src/
    ├── app/
    │   ├── app.routes.ts             # Rutas con carga diferida
    │   ├── features/
    │   │   ├── home/                 # Portada, catálogo de juegos y sus pruebas
    │   │   ├── charadas/             # Juego (ver "Arquitectura de un juego")
    │   │   └── impostor/             # Ídem; saved-players.ts guarda los participantes
    │   └── shared/
    │       ├── fit-text/             # Directiva que da al texto el mayor tamaño que cabe
    │       ├── focus/                # Foco al cambiar de etapa o de página
    │       ├── game-icon/            # Ícono de cada juego
    │       ├── hold-to-reveal/       # Directiva de mantener presionado para revelar
    │       ├── how-to-play/          # Botón y diálogo con las reglas de cada juego
    │       ├── leave-game/           # Confirmar antes de perder una partida en curso
    │       ├── random/               # Azar inyectable (RANDOM), sacar y mezclar
    │       ├── screen-wake-lock/     # Mantener la pantalla encendida durante una partida
    │       ├── share-link/           # Compartir o copiar el enlace del sitio
    │       ├── site-header/          # Encabezado compartido, con el botón de tema
    │       ├── theme/                # Tema claro u oscuro, elegido o del dispositivo
    │       └── update-notice/        # Aviso de versión nueva
    ├── testing/                      # Ayudas para pruebas (azar fijo, Wake Lock simulado)
    ├── index.html
    ├── main.ts
    └── styles.css                    # Tailwind, tema y clases compartidas (btn-*, card)
```

### Arquitectura de un juego

Cada juego vive en `src/app/features/<juego>/` y sigue el mismo patrón. Úsalo también para los
juegos nuevos:

```text
<juego>/
├── <juego>.ts / .html        # Contenedor: encabezado de la página y @switch por etapa
├── <juego>-game.ts           # Servicio con el estado de la partida (signals); se provee en
│                             # el contenedor con `providers`: cada visita empieza de cero
├── <juego>-game.spec.ts      # Opcional: pruebas del servicio que la interfaz no alcanza
├── <juego>-rules.ts          # Reglas puras: sin Angular, DOM ni almacenamiento
├── <juego>-rules.spec.ts     # Pruebas unitarias de las reglas, con azar determinista
├── <juego>.spec.ts           # Pruebas de comportamiento a través de la interfaz
├── <juego>-words.json        # Banco de contenido (más <juego>-words.ts si necesita tipos)
└── stages/<etapa>/           # Un componente por etapa; inyecta el servicio con inject()
```

- **Reglas puras:** toda decisión del juego (repartir, validar, calcular un resultado) va en
  `<juego>-rules.ts` y recibe lo que necesita como parámetro, incluido el azar. Así se prueba en
  milisegundos y sin interfaz.
- **Azar:** nunca uses `Math.random` directamente. Inyecta `RANDOM` (`shared/random`) en el
  servicio y pásalo a las reglas; para sacar sin repetir usa `drawRandom`, y para mezclar,
  `shuffle`. En las pruebas, `sequenceRandom` (`src/testing`) da valores fijos.
- **Estado:** el servicio coordina reglas y signals; los componentes de etapa solo muestran el
  estado y llaman a sus métodos. Lo que use el navegador (almacenamiento, Wake Lock) va en un
  archivo o servicio propio, no en las reglas.
- **Foco y títulos:** el contenedor llama a `focusOnStageChange` (`shared/focus`) y cada etapa
  marca con `data-stage-focus` el elemento que recibe el foco al llegar a ella, normalmente su
  título. Cada ruta declara su `title` en `app.routes.ts` ("<Juego> · Juegos de reunión"); al
  navegar entre páginas el foco va al `h1`.
- **Estilos:** usa `btn-primary`, `btn-secondary`, `btn-stepper`, `card` y `shadow-card` de
  `styles.css` en vez de copiar las cadenas de Tailwind; agrega variantes (ancho, tamaño, margen)
  con utilidades.
- **Tema oscuro:** `styles.css` redefine los colores cuando `<html>` tiene `data-theme="dark"`; las pantallas no usan variantes `dark:`. Si usas un color de Tailwind nuevo, agrega ahí
  su versión oscura.

Los bancos de palabras están junto a su juego: `src/app/features/charadas/charadas-words.json`
y `src/app/features/impostor/impostor-words.json`. El banco de Impostor se organiza por
categorías y cada palabra contiene varias pistas.

El estado de una partida se mantiene en el dispositivo mientras la aplicación está abierta. Los
nombres de los participantes de Impostor se guardan en el navegador (`localStorage`) para
recuperarlos al recargar; nada se sincroniza con otros dispositivos ni se guarda en una cuenta o
backend.

### Instalación, uso sin conexión y vista previa

- La aplicación es una PWA: se puede instalar desde el navegador del celular y, después de la
  primera visita, funciona sin conexión. El service worker de Angular (`ngsw-config.json`) guarda
  la aplicación completa; solo se activa en la compilación de producción.
- Netlify inyecta un comentario y un script en `index.html` al servirlo, lo que rompería la
  verificación de hashes del service worker y desactivaría el uso sin conexión. Por eso
  `npm run build` ejecuta `scripts/ngsw-index-sin-hash.mjs`, que quita de `ngsw.json` solo el hash
  de `/index.html`; los JS y CSS siguen verificándose. Compila siempre con `npm run build`, no con
  `ng build` directamente.
- Al publicar una versión nueva, el service worker la descarga en segundo plano y la aplicación
  avisa cuando está lista (`shared/update-notice`). **Actualizar** recarga la página; **Ahora no**
  oculta el aviso y la versión se usa al volver a abrirla. Nunca se recarga sola, porque se
  perdería la partida en curso. También busca versiones nuevas al volver a primer plano.
- `public/manifest.webmanifest` define nombre, colores e íconos (`public/icons/`, con una
  versión adaptable `maskable`). `public/apple-touch-icon.png` es el ícono para iOS.
- `src/index.html` incluye la descripción y las etiquetas Open Graph para que el enlace muestre
  título e imagen (`public/og-image.png`, 1200×630) al compartirlo. Si cambia el dominio,
  actualiza `og:url` y `og:image`, que deben ser direcciones absolutas.

### Accesibilidad que se debe conservar

- Al cambiar de pantalla o de etapa, el foco va a la pantalla nueva (su título o, en Charadas, la
  tarjeta), para que quien usa teclado o lector de pantalla no vuelva al inicio de la página. La
  primera carga no mueve el foco.
- Si el botón pulsado se deshabilita al pasar de turno o de palabra, el foco va a lo siguiente que se
  usa: el turno en Impostor y la tarjeta en Charadas. Una tecla que sigue presionada al llegar a la
  tarjeta no la revela.
- Cada página tiene su propio título. `e2e/navigation.e2e.ts` comprueba ambas reglas, que AXE no
  revisa.

### Tema claro y oscuro

- Mientras no se elija un tema, la aplicación sigue el del dispositivo y cambia con él sin
  recargar.
- El botón de sol o luna del encabezado, presente en todas las pantallas, cambia entre claro y
  oscuro. La elección se guarda en el navegador (`localStorage`) y desde entonces prevalece sobre
  la del dispositivo.
- `public/theme.js` aplica el tema antes de dibujar la página para que no parpadee al abrirla; es
  un archivo aparte porque la CSP bloquea los scripts en línea. `shared/theme` maneja los cambios
  posteriores y usa la misma clave de `localStorage`. `theme.spec.ts` y `e2e/theme.e2e.ts` cubren
  este comportamiento.
- Ambos temas deben cumplir el contraste de WCAG AA, que `e2e/accessibility.e2e.ts` comprueba.

### Comportamiento que se debe conservar en el catálogo

- Cada juego disponible en el proyecto debe tener su propia tarjeta en el home y un enlace a su
  propia pantalla; no agrupar juegos distintos en una misma tarjeta.
- Cada juego debe tener una sección independiente en este README que describa su comportamiento
  esperado y las reglas que deben preservarse. Actualiza esa sección al añadir un juego o cambiar
  intencionalmente su funcionalidad.
- Cada tarjeta de juego completa debe ser un enlace accesible a su juego, no solo el texto de
  acción dentro de la tarjeta. Evita anidar enlaces u otros controles interactivos en ella.
- Las tarjetas muestran información breve y útil, como el número de participantes, y tienen un
  indicador visible de que se puede entrar al juego.
- Todas las tarjetas comparten el mismo estilo: ningún juego se resalta sobre los demás. Si en el
  futuro se destaca uno (por ejemplo, por ser nuevo), debe ir con una etiqueta visible que
  explique el motivo.
- Cada juego tiene su propio ícono (`shared/game-icon`), el mismo en la portada y en su pantalla.
- El botón **Compartir con el grupo** del home abre el menú de compartir del dispositivo; si no
  existe, copia el enlace, y si tampoco se puede copiar, lo muestra.
- Cada juego tiene un botón **¿Cómo se juega?** (`shared/how-to-play`), disponible en todas sus
  etapas, que abre las reglas en un diálogo sin interrumpir la partida. Si cambian las reglas de
  un juego, actualiza también ese texto.
- Durante la partida el encabezado se compacta a una fila con el nombre del juego y **¿Cómo se
  juega?**, sin la descripción; al volver a la configuración (dificultad en Charadas, cantidad,
  nombres o participantes en Impostor) regresa completo.
- Salir de una partida en curso (enlaces, «atrás», recargar o cerrar) pide confirmación
  (`shared/leave-game`); sin partida en curso no se pregunta nada. La partida no se guarda. Dentro
  de la aplicación pregunta un diálogo; al recargar o cerrar, el navegador, y algunos (como Safari en
  iPhone) pueden no hacerlo. **Actualizar** no vuelve a preguntar, porque el aviso ya lo advierte.
- Al revelar una tarjeta, el celular vibra un instante si el navegador lo permite (en iPhone no). La
  vibración es igual para todos, para no delatar un rol.
- El footer del home ofrece un enlace accesible al repositorio oficial de GitHub.

### Comportamiento que se debe conservar en Charadas

- Debe haber tres dificultades seleccionables: fácil, intermedio y difícil. Cada una usa su
  propio banco de palabras.
- Las palabras se seleccionan al azar sin repetirse durante una partida, hasta agotar el banco
  de la dificultad elegida. El tamaño mostrado debe corresponder al banco real.
- La tarjeta debe revelar la palabra solo mientras se mantiene presionada. Al soltarla,
  cancelar la pulsación o finalizar la interacción con teclado, la palabra vuelve a ocultarse.
  Debe seguir funcionando con puntero y con teclado.
- Durante la partida la tarjeta ocupa el alto disponible y la palabra se muestra al mayor tamaño que
  cabe (`shared/fit-text`), sin partir palabras.
- El botón **Siguiente palabra** solo se habilita después de revelar la palabra actual al menos
  una vez. Después puede ocultarse al soltarla y avanzar sin mostrarla de nuevo; no debe
  introducir repeticiones. Al agotarse el banco, se informa que la partida terminó.
- Mientras hay una partida en curso, la pantalla se mantiene encendida (Wake Lock API) y se
  libera al volver a elegir dificultad o salir. En navegadores sin soporte no hace nada.
- **Jugar de nuevo** mezcla y reinicia el banco completo de la dificultad actual; **Cambiar
  dificultad** permite volver a elegir el nivel y comenzar una nueva partida.
- Cada consigna de `charadas-words.json` aparece una sola vez en todo el banco: no se repite
  dentro de una dificultad ni entre dificultades, ignorando tildes y mayúsculas. Las consignas
  deben ser breves (máximo seis palabras) y fáciles de representar. Fácil e intermedio usan
  palabras o frases cortas; difícil puede incluir refranes y expresiones conocidas.
- Al añadir o modificar estas reglas, actualiza las pruebas: `charadas.spec.ts` cubre el banco, el
  revelado, la cancelación, el teclado, el foco, la pantalla encendida, la ausencia de
  repeticiones y el reinicio; `charadas-rules.spec.ts` cubre las dificultades y el banco.

### Comportamiento que se debe conservar en Impostor

- La configuración debe solicitar primero la cantidad de participantes —de 3 a 12— y anunciar
  cuántos impostores habrá: uno con 3 a 6 jugadores y dos con 7 a 12.
- El mínimo de 3 permite jugar con un impostor y dos participantes restantes. El máximo de 12
  es un límite de diseño para mantener manejable una partida en un solo dispositivo.
- Los nombres de los participantes se recuerdan en el dispositivo: al recargar o volver a abrir
  el juego se retoma en la lista de participantes, nunca en una ronda en curso. **Empezar de cero**
  olvida esos nombres y vuelve a preguntar la cantidad de jugadores. Si los datos guardados no son
  válidos, se ignoran.
- Antes de repartir roles, todos los participantes deben tener un nombre no vacío y único
  (ignorando mayúsculas, minúsculas y espacios adicionales). Se deben poder editar, ordenar,
  agregar o eliminar participantes, respetando el mínimo y máximo. Un participante agregado
  recibe un nombre provisional ("Jugador N") que nunca repite uno en uso, y no se pueden repartir
  roles mientras haya nombres repetidos.
- Cada ronda asigna al azar una palabra del banco categorizado, los impostores y una pista para
  cada impostor. Con dos impostores, cada uno recibe una pista distinta de la misma palabra. Las
  palabras no se repiten entre rondas de una misma sesión hasta agotar el banco completo.
- El banco de `impostor-words.json` debe mantener palabras únicas y dos pistas breves y
  distintas (máximo cinco palabras) por palabra; deben sugerir asociaciones sin definir
  directamente la respuesta ni repetir una pista genérica.
- Los roles se revisan en privado pasando un mismo dispositivo, de uno en uno. La tarjeta revela
  el rol mientras se mantiene presionada y lo oculta al soltarla o cancelar la interacción; debe
  funcionar con puntero y teclado. Los jugadores normales reciben la palabra secreta y cada
  impostor recibe su pista, sin revelar la palabra.
- Las dos caras de rol de la tarjeta se ven iguales por fuera (mismo tamaño y colores) para que
  nadie distinga al impostor mirando el dispositivo.
- Durante el reparto debe quedar visible quién está revisando: la tarjeta muestra «Pásale el
  celular a» y su nombre, que solo se oculta mientras se mantiene presionada. El orden se puede
  modificar desde la lista plegada **Cambiar orden o jugadores**, que se cierra al pasar al
  siguiente jugador. Reordenar a mitad del reparto no debe saltar ni repetir a ningún
  participante: cada uno revisa su rol exactamente una vez y el reparto termina cuando todos lo
  han hecho. Si se elimina a un participante durante la ronda, se deben invalidar los roles y
  repartirlos de nuevo antes de continuar.
- El botón **Siguiente participante** (**Terminar reparto** en el último turno) solo se habilita
  después de que el participante actual haya mantenido presionada su tarjeta al menos una vez, con
  puntero o teclado, para que un doble toque no salte a nadie sin ver su rol. Cada turno y cada
  ronda empiezan con el botón deshabilitado; reordenar no lo vuelve a deshabilitar.
- Al pasar al siguiente, el foco va a «Jugador N de M», que incluye el nombre para los lectores de
  pantalla: así se anuncia de quién es el turno y el teclado no pierde su lugar.
- Desde el reparto de roles hasta los resultados, la pantalla se mantiene encendida (Wake Lock
  API) para que no se apague mientras el dispositivo pasa de mano en mano; se libera al volver a
  los participantes o salir del juego.
- Tras el reparto, el grupo puede debatir y pasar a una votación pública por participante.
  Deben permitirse entre cero y tantos votos por persona como jugadores haya, el total no puede
  superar el número de participantes y no se puede finalizar una votación vacía.
- Los resultados deben resaltar quién era realmente impostor, contemplar empates, distinguir
  cuando se atrapa solo a uno de dos impostores, usar singular o plural según la cantidad de
  impostores y permitir revelar la palabra y su categoría. La solución no debe mostrarse durante
  la revisión privada.
- El resultado se distingue de un vistazo: dorado con confeti si gana el grupo, rojo con el ícono del
  impostor si escapa, y neutro si hay empate o solo se atrapa a uno. Con movimiento reducido no hay
  animación. El texto siempre dice el resultado; el color y el ícono solo lo refuerzan.
- Al cambiar estas reglas, actualiza las pruebas: `impostor.spec.ts` cubre a través de la
  interfaz los límites de participantes, nombres duplicados, asignación de roles, pistas,
  privacidad y ocultamiento, reordenamiento, eliminación, participantes guardados, foco, pantalla
  encendida, votos, empates y resultados con uno o dos impostores (incluida la captura parcial);
  `impostor-rules.spec.ts` cubre las reglas puras (reparto, nombres, resultado, datos guardados)
  e `impostor-game.spec.ts`, lo que la interfaz no alcanza.

## Contribuir

1. Crea una rama de funcionalidad desde `develop`, usando un nombre descriptivo:

   ```bash
   git switch develop
   git pull
   git switch -c feature/nombre-del-cambio
   ```

2. Mantén los cambios enfocados y crea commits pequeños con mensajes claros. Se recomienda el
   formato Conventional Commits, por ejemplo `feat: add new game` o `fix: prevent duplicate words`.
3. Antes de abrir una Pull Request hacia `develop`, ejecuta en local las pruebas unitarias, el
   build de producción y las pruebas end-to-end; deben pasar todas:

   ```bash
   npm run verify
   # En Windows sin el Chromium de Playwright: PW_CHANNEL=msedge npm run verify
   ```

   El CI de GitHub Actions no corre en las PR hacia `develop`: solo es obligatorio para publicar.
   En las PR de `develop` hacia `main` ejecuta los jobs `CI / Tests and build` y
   `CI / E2E (accesibilidad, sin conexión y visual)`, y el ruleset de `main` exige que ambos
   pasen antes de integrar. También se puede lanzar a mano desde la pestaña **Actions**.
4. Abre una Pull Request de `feature/...` hacia `develop` y describe los cambios y las
   verificaciones realizadas.
5. Las versiones aprobadas se integran de `develop` a `main` con una Pull Request, que debe pasar
   el CI. `main` es la rama de producción y activa el despliegue de Netlify. Las ramas
   `feature/...` se borran automáticamente al integrarse; `develop` y `main` están protegidas.

### Publicar una versión

Las versiones siguen [SemVer](https://semver.org/lang/es/): `MAJOR.MINOR.PATCH` (corrección:
PATCH; funcionalidad nueva compatible: MINOR).

1. En una rama `feature/version-X.Y.Z` desde `develop`, sube la versión sin crear etiqueta y
   verifica:

   ```bash
   npm version X.Y.Z --no-git-tag-version
   npm run verify
   ```

   Integra esa rama en `develop` con una Pull Request.
2. Abre una Pull Request de `develop` hacia `main` titulada `Publicación vX.Y.Z`, con el tipo
   **Publicación de `develop` a `main`** marcado. Integra cuando pasen los dos jobs del CI.
3. Espera el despliegue de Netlify y comprueba en el sitio publicado que carga con estilos, que
   las rutas recargan bien y que funciona sin conexión.
4. Crea el release en GitHub con la etiqueta `vX.Y.Z` sobre `main` y notas que separen lo que
   cambia para los jugadores de lo que cambia en el desarrollo, enlazando las PR incluidas.

Sigue las convenciones de [`.github/copilot-instructions.md`](.github/copilot-instructions.md).
En particular, diseña mobile-first, comprueba que no haya desbordamiento horizontal y conserva la
accesibilidad y las áreas táctiles cómodas.

## Desplegar en Netlify

El archivo [`netlify.toml`](netlify.toml) configura el comando `npm run build`, la carpeta
`dist/juegos-de-reunion/browser` y la regla de fallback para que las rutas de Angular funcionen
al abrirse o recargarse directamente. La aplicación no necesita backend, funciones, plugins ni
variables secretas.

Los archivos con hash en el nombre (`main-*.js`, `chunk-*.js`, `styles-*.css`) se sirven con
caché de un año (`immutable`), porque cambian de nombre cuando cambia su contenido; `index.html`,
`ngsw.json` y `ngsw-worker.js` no llevan hash y siguen sin caché para que las actualizaciones
lleguen. `public/robots.txt` permite indexar todo el sitio.

También define cabeceras de seguridad para todo el sitio (Content-Security-Policy,
`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` y `Permissions-Policy`). La CSP
solo permite scripts propios del sitio, por eso `angular.json` desactiva `inlineCritical`: esa
optimización carga el CSS con un manejador `onload` en línea que la CSP bloquearía y dejaría la
página sin estilos. Si se agregan recursos externos (fuentes, imágenes o analítica), hay que
ampliar la CSP en `netlify.toml`.

### Sitio publicado

- [Abrir Juegos de reunión](https://pa-parchar.netlify.app/)
- [Abrir Charadas](https://pa-parchar.netlify.app/charadas)
- [Abrir Impostor](https://pa-parchar.netlify.app/impostor)

Las tres direcciones responden desde Netlify. Después de cada despliegue, comprueba también la
navegación y recarga directa de las rutas en un navegador.

### Configuración inicial

1. Sube el repositorio a GitHub, incluyendo `netlify.toml`, `package.json` y `package-lock.json`.
2. Entra a [Netlify](https://app.netlify.com/) y selecciona **Add new project** >
   **Import an existing project**.
3. Conecta GitHub, autoriza el acceso solicitado y selecciona este repositorio.
4. Configura `main` como rama de producción. Netlify puede leer los ajustes del archivo
   `netlify.toml`; si solicita los valores manualmente, usa:
   - Build command: `npm run build`
   - Publish directory: `dist/juegos-de-reunion/browser`
   - Production branch: `main`
5. Inicia el despliegue. Netlify proporcionará una URL `*.netlify.app`; también se puede
   configurar un dominio propio si se desea.

### Publicaciones posteriores

Integra los cambios aprobados en `main` para que Netlify genere un despliegue de producción.
Los cambios de otras ramas pueden revisarse con Deploy Previews si están habilitados en la
configuración de Netlify.

Netlify ofrece un plan gratuito, sujeto a los límites y condiciones vigentes de la plataforma.
Las compilaciones, solicitudes y transferencia pueden consumir créditos. Para controlar el uso,
evita activar despliegues innecesarios y revisa el consumo desde la cuenta de Netlify. Consulta
la [página de precios de Netlify](https://www.netlify.com/pricing/) para ver los términos
actuales.
