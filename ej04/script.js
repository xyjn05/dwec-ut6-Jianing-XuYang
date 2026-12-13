/**
 * Ejercicio 4 · Reserva de mesa
 * Autor/a: Jianing Xu Yang
 * Qué hace este fichero:
 * Gestiona un formulario de reserva de mesa: cuenta los caracteres del
 * nombre, muestra "Mesa para N" al cambiar los comensales, borra los
 * comentarios con Escape, resalta el grupo del campo que tiene el foco y,
 * al enviar, valida el nombre y añade la reserva a la lista sin recargar
 * la página.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ---------------------------------------------------------------
  // 1. Referencias al DOM
  // ---------------------------------------------------------------
  const form = document.getElementById('form-reserva');
  const nombre = document.getElementById('nombre');
  const contador = document.getElementById('contador');
  const personas = document.getElementById('personas');
  const infoMesa = document.getElementById('info-mesa');
  const comentario = document.getElementById('comentario');
  const lista = document.getElementById('reservas');

  /** A partir de este número de caracteres el contador se marca en rojo. */
  const LIMITE_AVISO = 35;

  // ---------------------------------------------------------------
  // 2. Funciones de pintado
  // Se separan del manejador porque también hay que llamarlas después
  // de form.reset(), que NO dispara los eventos input ni change.
  // ---------------------------------------------------------------

  /**
   * Muestra el número de caracteres del nombre y marca el aviso de límite.
   * @returns {void}
   */
  function pintarContador() {
    const n = nombre.value.length;
    contador.textContent = n;
    // toggle(clase, condición): el estado visual se controla con una clase
    // CSS, no escribiendo estilos desde JavaScript.
    contador.classList.toggle('limite', n >= LIMITE_AVISO);
  }

  /**
   * Muestra para cuántos comensales es la mesa elegida.
   * @returns {void}
   */
  function pintarMesa() {
    infoMesa.textContent = `Mesa para ${personas.value}`;
  }

  // ---------------------------------------------------------------
  // 3. Manejadores
  // ---------------------------------------------------------------

  /**
   * Escape en los comentarios los vacía.
   * @param {KeyboardEvent} e Evento keydown.
   * @returns {void}
   */
  function alPulsarTecla(e) {
    if (e.key === 'Escape') {
      comentario.value = '';
    }
  }

  /**
   * Resalta el grupo del campo que acaba de recibir el foco.
   * @param {FocusEvent} e Evento focusin.
   * @returns {void}
   */
  function alEntrarFoco(e) {
    // closest sube desde el campo hasta su .grupo. Si el foco está en el
    // botón (que no está en ningún grupo) devuelve null, y el ?. evita el
    // error en lugar de fallar.
    e.target.closest('.grupo')?.classList.add('activo');
  }

  /**
   * Quita el resalte del grupo del campo que acaba de perder el foco.
   * @param {FocusEvent} e Evento focusout.
   * @returns {void}
   */
  function alSalirFoco(e) {
    e.target.closest('.grupo')?.classList.remove('activo');
  }

  /**
   * Envío del formulario: valida el nombre y añade la reserva a la lista.
   * @param {SubmitEvent} e Evento submit.
   * @returns {void}
   */
  function alEnviar(e) {
    // Lo primero: sin esto el navegador recargaría la página.
    e.preventDefault();

    // trim() quita espacios: un nombre de solo espacios cuenta como vacío.
    const nombreLimpio = nombre.value.trim();
    if (nombreLimpio === '') {
      // Se devuelve el foco al campo para que el usuario sepa qué falta
      // y pueda corregirlo sin usar el ratón.
      nombre.focus();
      return;
    }

    const comentarioLimpio = comentario.value.trim();

    // Si no hay comentario, se omite el guion para no dejar "Ana — ".
    let texto = `[${personas.value} pers.] ${nombreLimpio}`;
    if (comentarioLimpio !== '') {
      texto += ` — ${comentarioLimpio}`;
    }

    const li = document.createElement('li');
    // textContent y no innerHTML: si el usuario escribe <b>, se muestra
    // como texto y nunca se interpreta como HTML.
    li.textContent = texto;
    lista.append(li);

    // reset() devuelve los campos a su valor inicial, pero no avisa con
    // eventos: hay que repintar a mano el contador y el texto de la mesa.
    form.reset();
    pintarContador();
    pintarMesa();
  }

  // ---------------------------------------------------------------
  // 4. Registro de eventos
  // ---------------------------------------------------------------

  /**
   * Registra todos los manejadores en un solo sitio.
   * @returns {void}
   */
  function init() {
    // input: se dispara en cada cambio, ideal para contadores.
    nombre.addEventListener('input', pintarContador);

    // change: se dispara al confirmar el valor; en un select, al elegir.
    personas.addEventListener('change', pintarMesa);

    comentario.addEventListener('keydown', alPulsarTecla);

    // focusin/focusout SÍ burbujean (a diferencia de focus/blur), así que
    // un solo manejador en el formulario sirve para todos los campos.
    form.addEventListener('focusin', alEntrarFoco);
    form.addEventListener('focusout', alSalirFoco);

    // submit lo emite el formulario, no el botón; así también funciona al
    // pulsar Intro dentro de un campo.
    form.addEventListener('submit', alEnviar);

    // Estado inicial coherente con los valores que trae el HTML.
    pintarContador();
    pintarMesa();
  }

  init();
});