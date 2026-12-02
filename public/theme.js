// Tema antes del primer pintado, para que el modo oscuro no destelle en claro.
// Archivo externo (no inline) para que la CSP pueda prohibir scripts en línea.
;(function () {
  var t
  try {
    t = localStorage.getItem('amigo-secreto:tema')
  } catch (e) {}
  if (t !== 'light' && t !== 'dark') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  document.documentElement.dataset.theme = t
  if (t === 'dark') {
    var m = document.querySelector('meta[name="theme-color"]')
    if (m) m.setAttribute('content', '#2a2622')
  }
})()
