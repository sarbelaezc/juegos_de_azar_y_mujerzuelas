// Aplica el tema antes de dibujar la página, para que no parpadee al abrirla. Va en un archivo
// propio porque la CSP bloquea los scripts en línea. src/app/shared/theme/theme.ts usa la misma
// clave y se encarga de los cambios posteriores.
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem('tema');
  } catch (error) {
    // Sin almacenamiento disponible: se usa el tema del dispositivo.
  }
  var dark =
    saved === 'dark' ||
    (saved !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
})();
