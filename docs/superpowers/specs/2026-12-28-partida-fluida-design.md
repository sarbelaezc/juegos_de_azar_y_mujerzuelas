# Partida más fluida: encabezado, tarjetas y reparto

## Intención

Que la partida se sienta fluida al pasar el celular y que nadie vea ni toque lo que no debe.

## Objetivos

1. **Encabezado compacto desde que empieza la partida.** En Charadas (jugando y terminada) y en
   Impostor (reparto, debate, votación y resultados) se ve una sola fila con el nombre del juego
   como `h1` pequeño y «¿Cómo se juega?». Sin ícono, antetítulo ni descripción. La configuración
   (dificultad; cantidad, nombres y lista de participantes) queda como hoy.
2. **La tarjeta no delata al impostor.** Mismo fondo amarillo y mismo color de texto para todos,
   en ambos temas. Solo cambia el contenido.
3. **Reparto despejado.** La tarjeta muestra «Jugador N de M», «Pásale el celular a» y el nombre
   en grande, la indicación de mantener presionado y «Siguiente participante» / «Terminar
   reparto». La lista de orden queda plegada bajo «Cambiar orden o jugadores»; al abrirla es la
   de hoy.

## Fuera de alcance

Guardar la partida, votación tocando el nombre, botón fijo y colores por juego. No cambian las
reglas del juego.

## Ampliación (aprobada después)

- **Confirmar la salida** solo con partida en curso. Se descartó guardarla: el README pide no
  retomar una ronda de Impostor en curso.
- **Vibración** corta e idéntica para todos al revelar.
- **Charadas más grande:** la tarjeta ocupa el alto disponible y la palabra, lo que quepa.
- **Resultado de Impostor** con ícono, color y animación breve según quién gane.
- **Íconos propios** por juego; los colores se quedan como estaban.

## Restricciones

- El orden se sigue pudiendo cambiar durante el reparto, y eliminar a alguien invalida los roles
  (README).
- Se conservan el foco al cambiar de etapa, WCAG 2.2 AA en ambos temas y 320 px sin
  desplazamiento horizontal.
- Cambian las capturas de referencia de Windows y Linux.

## Enfoques

- **Lista plegada (elegido):** evita toques accidentales sin perder la función.
- **Quitar la lista del reparto:** más limpio, pero incumple la regla de poder cambiar el orden.
- **Dejarla y confirmar al eliminar:** la pantalla sigue cargada.

## Queda a criterio de quien lo construya

Medidas y espaciado, y cómo se comparte el encabezado entre los dos juegos.
