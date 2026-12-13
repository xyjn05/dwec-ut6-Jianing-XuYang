/**
 * Ejercicio 3 · El recorrido en un menú
 * Autor/a: Jianing Xu Yang
 * Qué hace este fichero: 
 * Muestra por dónde pasa un clic hecho sobre un enlace anidado en
 * nav > ul > li > a. Registra un manejador en burbujeo en cada nivel y,
 * opcionalmente, otro en captura en el nav. Dos casillas permiten activar
 * la captura y cortar la propagación en el <li>. El enlace no navega.
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Referencias al DOM

  const registro = document.getElementById('registro');
  const casillaCaptura = document.getElementById('capturar');
  const casillaParar = document.getElementById('parar');
  const btnLimpiar = document.getElementById('limpiar');
  const menu = document.getElementById('menu');

  /**
   * Ids de los cuatro niveles, de dentro (el enlace) hacia fuera (el menú),
   * que es el orden en que recorre el evento en burbujeo.
   */
  const NIVELES = ['enlace', 'item', 'lista', 'menu'];

  // 2. Funciones auxiliares

  /**
   * Añade una línea al final del registro.
   * @param {string} texto Línea a mostrar.
   * @returns {void}
   */

  function anotar(texto) {
    const li = document.createElement('li');
    // textContent y no innerHTML: el texto se muestra tal cual.
    li.textContent = texto;
    registro.append(li);
  }

  /**
   * Describe el evento recibido: quién lo escucha, dónde se originó y en
   * qué fase está.
   * @param {string} fase 'captura' o 'burbujeo', según cómo se registró.
   * @param {Event} e Evento recibido.
   * @returns {string} Línea lista para anotar.
   */

  function describir(fase, e) {
    // currentTarget: el elemento donde está registrado ESTE manejador.
    // target: el elemento donde se originó el clic (siempre el enlace).
    // eventPhase: 1 captura, 2 objetivo, 3 burbujeo.
    return `${fase} · currentTarget=${e.currentTarget.id} · ` +
      `target=${e.target.id} · eventPhase=${e.eventPhase}`;
  }

  // 3. Manejadores

  /**
   * Manejador de click en burbujeo, común a los cuatro niveles.
   * @param {MouseEvent} e Evento click.
   * @returns {void}
   */

  function alBurbujear(e) {
    anotar(describir('burbujeo', e));

    // Solo en el enlace: cancelar la navegación. Es independiente de la
    // propagación: el evento sigue subiendo aunque no se navegue.
    if (e.currentTarget.id === 'enlace') {
      e.preventDefault();
    }

    // Solo en el <li> y solo si la casilla está marcada. Se anota DESPUÉS
    // de la línea del propio <li>, que sí llega a ejecutarse: stopPropagation
    // no impide que terminen los manejadores del elemento actual, solo que
    // el evento siga hacia lista y menu.
    if (e.currentTarget.id === 'item' && casillaParar.checked) {
      e.stopPropagation();
      anotar('⛔ stopPropagation() en item');
    }
  }

  /**
   * Manejador de click en captura, registrado en el menú.
   * @param {MouseEvent} e Evento click.
   * @returns {void}
   */

  function alCapturar(e) {
    // El manejador está registrado siempre y la casilla se consulta aquí,
    // en cada clic. Así no hay que registrar ni retirar el manejador cada
    // vez que el usuario marca o desmarca la casilla.
    if (casillaCaptura.checked) {
      anotar(describir('captura', e));
    }
  }

  /**
   * Vacía el registro.
   * @returns {void}
   */

  function limpiar() {
    // replaceChildren() sin argumentos elimina todos los hijos.
    registro.replaceChildren();
  }

  // 4. Registro de eventos

  /**
   * Registra todos los manejadores en un solo sitio.
   * @returns {void}
   */

  function init() {
    // Un bucle evita repetir cuatro veces la misma línea.
    // Sin tercer argumento, addEventListener escucha en burbujeo.
    NIVELES.forEach((id) => {
      document.getElementById(id).addEventListener('click', alBurbujear);
    });

    // { capture: true } hace que escuche en la fase de captura, que ocurre
    // ANTES de llegar al objetivo.
    menu.addEventListener('click', alCapturar, { capture: true });

    btnLimpiar.addEventListener('click', limpiar);
  }

  init();
});
