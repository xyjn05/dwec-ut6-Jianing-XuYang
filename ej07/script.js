/**
 * Ejercicio 7 · Preguntas frecuentes en acordeón
 * Autor/a: Jianing Xu Yang
 * Qué hace este fichero:
 * Convierte una lista de preguntas en un acordeón accesible. Un clic abre
 * o cierra la respuesta; si "Solo una respuesta abierta" está marcada, al
 * abrir una se cierran las demás. Con el teclado, las flechas, Inicio y Fin
 * mueven el foco entre preguntas. Patrón de referencia: WAI-ARIA APG ·
 * Accordion.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ---------------------------------------------------------------
  // 1. Referencias al DOM
  // ---------------------------------------------------------------
  const faq = document.getElementById('faq');
  const soloUna = document.getElementById('solo-una');

  // ---------------------------------------------------------------
  // 2. Funciones auxiliares
  // ---------------------------------------------------------------

  /**
   * Devuelve los botones de pregunta, en el orden en que aparecen.
   * Se consulta cada vez que hace falta, en lugar de guardarlos al
   * principio, para que siga funcionando si algún día se añaden preguntas.
   * @returns {HTMLButtonElement[]}
   */
  function obtenerPreguntas() {
    // Los spread [...] convierten la NodeList en un array de verdad, que
    // tiene indexOf() y at().
    return [...faq.querySelectorAll('.faq-boton')];
  }

  /**
   * Indica si una pregunta está abierta.
   * El estado se lee del atributo aria-expanded: es la única fuente de
   * verdad, así lo que se ve y lo que anuncia el lector de pantalla nunca
   * se desincronizan.
   * @param {HTMLButtonElement} boton Botón de la pregunta.
   * @returns {boolean}
   */
  function estaAbierta(boton) {
    return boton.getAttribute('aria-expanded') === 'true';
  }

  /**
   * Abre o cierra una pregunta, actualizando el botón y su panel.
   * @param {HTMLButtonElement} boton Botón de la pregunta.
   * @param {boolean} abrir true para abrir, false para cerrar.
   * @returns {void}
   */
  function establecer(boton, abrir) {
    // El estado se escribe en aria-expanded; el CSS lee ese mismo
    // atributo para cambiar el signo + por −.
    boton.setAttribute('aria-expanded', String(abrir));

    // aria-controls guarda el id del panel que controla este botón.
    const panel = document.getElementById(boton.getAttribute('aria-controls'));
    // hidden oculta el panel a la vista y también a los lectores de pantalla.
    panel.hidden = !abrir;
  }

  // ---------------------------------------------------------------
  // 3. Manejadores
  // ---------------------------------------------------------------

  /**
   * Manejador único de click en el acordeón (delegación de eventos).
   * @param {MouseEvent} e Evento click.
   * @returns {void}
   */
  function alPulsarPregunta(e) {
    // Localizar: closest sube desde el elemento pulsado hasta el botón.
    const boton = e.target.closest('.faq-boton');

    // Salir si no es nuestro: el clic fue en una respuesta o en un hueco.
    if (!boton || !faq.contains(boton)) {
      return;
    }

    // Si estaba cerrada se abre; si estaba abierta se cierra.
    const abrir = !estaAbierta(boton);

    // Con "Solo una abierta", antes de abrir esta se cierran todas las demás.
    if (abrir && soloUna.checked) {
      obtenerPreguntas().forEach((otra) => {
        if (otra !== boton) {
          establecer(otra, false);
        }
      });
    }

    establecer(boton, abrir);
  }

  /**
   * Manejador único de keydown en el acordeón: mueve el foco entre
   * preguntas con flechas, Inicio y Fin.
   * @param {KeyboardEvent} e Evento keydown.
   * @returns {void}
   */
  function alPulsarTecla(e) {
    // Solo interesa cuando el foco está en una pregunta.
    const actual = e.target.closest('.faq-boton');
    if (!actual) {
      return;
    }

    const preguntas = obtenerPreguntas();
    const i = preguntas.indexOf(actual);
    const total = preguntas.length;
    let destino;

    switch (e.key) {
      case 'ArrowDown':
        // El módulo (%) hace el recorrido circular: tras la última, la primera.
        destino = preguntas[(i + 1) % total];
        break;
      case 'ArrowUp':
        // Se suma total antes del módulo porque (-1 % total) da -1 en JS,
        // y no existe preguntas[-1].
        destino = preguntas[(i - 1 + total) % total];
        break;
      case 'Home':
        destino = preguntas[0];
        break;
      case 'End':
        // at(-1) devuelve el último elemento del array.
        destino = preguntas.at(-1);
        break;
      default:
        // Cualquier otra tecla no es nuestra: se deja actuar al navegador.
        // En particular, Intro y Espacio ya activan un <button> por sí
        // solos, y eso genera un click que atiende alPulsarPregunta.
        return;
    }

    // Las flechas, Inicio y Fin desplazan la página por defecto: se cancela
    // para que solo muevan el foco.
    e.preventDefault();
    destino.focus();
  }

  // ---------------------------------------------------------------
  // 4. Registro de eventos
  // ---------------------------------------------------------------

  /**
   * Registra todos los manejadores en un solo sitio.
   * @returns {void}
   */
  function init() {
    // Dos manejadores en el contenedor sirven para todas las preguntas.
    faq.addEventListener('click', alPulsarPregunta);
    faq.addEventListener('keydown', alPulsarTecla);
  }

  init();
});