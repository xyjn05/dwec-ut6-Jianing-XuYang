/**
 * Ejercicio 2 · Panel de eventos del lienzo
 * Autor/a: Jianing Xu Yang
 * Qué hace este fichero:
 * Muestra en un panel información de los eventos que ocurren sobre el
 * lienzo como movimiento del ratón, doble clic, Alt + clic, de las teclas
 * pulsadas en el documento y del formulario de búsqueda, que no recarga
 * la página.
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Referencias al DOM
  const lienzo = document.getElementById('lienzo');
  const elTipo = document.getElementById('tipo');
  const elVentana = document.getElementById('ventana');
  const elPosLienzo = document.getElementById('lienzo-pos');
  const elTecla = document.getElementById('tecla');
  const formBuscar = document.getElementById('buscar');
  const elMensaje = document.getElementById('mensaje');

  /** Texto que se muestra en el panel cuando no hay datos. */
  const VACIO = '—';

  // 2. Funciones del panel

  /**
   * Muestra el tipo de evento y las dos posiciones del ratón:
   * respecto a la ventana (clientX/Y) y respecto al lienzo (offsetX/Y).
   * @param {MouseEvent} e Evento de ratón.
   * @returns {void}
   */

  function mostrarRaton(e) {
    elTipo.textContent = e.type;

    // clientX/Y se miden desde la esquina superior izquierda de la VENTANA.
    elVentana.textContent = `${Math.round(e.clientX)}, ${Math.round(e.clientY)}`;

    // offsetX/Y se miden desde la esquina del ELEMENTO sobre el que está el
    // ratón. Math.round porque algunos navegadores devuelven decimales.
    elPosLienzo.textContent = `${Math.round(e.offsetX)}, ${Math.round(e.offsetY)}`;
  }

  /**
   * Vacía todos los datos del panel y el mensaje de búsqueda.
   * @returns {void}
   */

  function limpiarPanel() {
    elTipo.textContent = VACIO;
    elVentana.textContent = VACIO;
    elPosLienzo.textContent = VACIO;
    elTecla.textContent = VACIO;
    elMensaje.textContent = '';
  }

  // 3. Manejadores del lienzo

  /**
   * Doble clic: alterna la clase "resaltado" en el lienzo y lo anota.
   * @param {MouseEvent} e Evento dblclick.
   * @returns {void}
   */

  function alDobleClic(e) {
    // toggle añade la clase si no está y la quita si está: no hace falta
    // guardar en una variable si el lienzo está resaltado o no.
    lienzo.classList.toggle('resaltado');
    mostrarRaton(e);
  }

  /**
   * Clic sencillo: solo interesa cuando se pulsa con Alt.
   * @param {MouseEvent} e Evento click.
   * @returns {void}
   */

  function alHacerClic(e) {
    // e.altKey vale true si Alt estaba pulsada en el momento del clic.
    if (e.altKey) {
      mostrarRaton(e);
      // Se escribe después de mostrarRaton para que "Alt + clic" quede como
      // último evento, en lugar de "click".
      elTipo.textContent = 'Alt + clic';
    }
  }

  // 4. Manejador del teclado

  /**
   * Muestra la tecla pulsada (key / code) y limpia el panel con Escape.
   * @param {KeyboardEvent} e Evento keydown.
   * @returns {void}
   */

  function alPulsarTecla(e) {
    // Si el foco está en un campo de texto, el usuario está escribiendo:
    // no se debe reaccionar (por ejemplo, Escape no debe borrar el panel).
    // e.target es el elemento con el foco, aunque el manejador esté en document.
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      return;
    }

    // key es la tecla lógica ('a', 'Escape'); code, la física ('KeyA').
    elTecla.textContent = `${e.key} / ${e.code}`;

    if (e.key === 'Escape') {
      limpiarPanel();
      // limpiarPanel borra también la tecla, así que se vuelve a escribir
      // para que Escape se vea reflejado, como pide la práctica.
      elTecla.textContent = `${e.key} / ${e.code}`;
    }
  }

  // 5. Manejador del formulario

  /**
   * Envío del formulario de búsqueda: evita la recarga y muestra el texto.
   * @param {SubmitEvent} e Evento submit.
   * @returns {void}
   */

  function alBuscar(e) {
    // Lo primero: sin esto el navegador enviaría el formulario y recargaría
    // la página, perdiendo todo el estado.
    e.preventDefault();

    // e.currentTarget es el formulario; .elements.q es el campo name="q".
    // trim() quita los espacios sobrantes del principio y del final.
    const texto = e.currentTarget.elements.q.value.trim();

    // textContent y no innerHTML: lo escrito por el usuario nunca se
    // interpreta como HTML.
    elMensaje.textContent = texto === ''
      ? 'Escribe algo para buscar.'
      : `Buscarías: ${texto}`;
  }

  // 6. Registro de eventos

  /**
   * Registra todos los manejadores de la página en un solo sitio, para
   * ver de un vistazo qué eventos se escuchan y dónde.
   * @returns {void}
   */
  
  function init() {
    lienzo.addEventListener('mousemove', mostrarRaton);
    lienzo.addEventListener('dblclick', alDobleClic);
    lienzo.addEventListener('click', alHacerClic);

    // En document porque el teclado actúa donde está el foco, no sobre el lienzo.
    document.addEventListener('keydown', alPulsarTecla);

    formBuscar.addEventListener('submit', alBuscar);
  }

  init();
});