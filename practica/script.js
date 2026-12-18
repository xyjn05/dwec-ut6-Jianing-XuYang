/**
 * Práctica evaluable UT6 · Tablero de tareas
 * Autor/a: Jianing Xu Yang
 
 * Qué hace este fichero:
 * Gestiona un tablero de tareas con tres columnas (Pendiente, En curso,
 * Hecha).
 *  - R1: alta de tareas con validación (submit + preventDefault).
 *  - R2: un único manejador de click en #tablero (delegación) para mover
 *        y borrar tarjetas.
 *  - R3: las tareas viven en un array y render() pinta el tablero; los
 *        manejadores solo cambian el array.
 *  - R4: filtro con antirrebote de 300 ms.
 *  - R5: atajos de teclado (n, /, ?) desactivables con una casilla.
 *  - R6: cada cambio lanza el evento personalizado "tablero:cambia" con un
 *        mensaje en detail; lo escuchan los contadores y la región aria-live.
 *  - R7: accesibilidad (elementos nativos, aria-label, foco gestionado).
 */

document.addEventListener('DOMContentLoaded', () => {
  // ---------------------------------------------------------------
  // 1. Referencias al DOM
  // Se buscan una sola vez: reutilizar variables es más barato que
  // consultar el DOM en cada acción.
  // ---------------------------------------------------------------
  const tablero = document.getElementById('tablero');
  const formTarea = document.getElementById('form-tarea');
  const campoNueva = document.getElementById('nueva');
  const elError = document.getElementById('error');
  const campoFiltro = document.getElementById('filtro');
  const casillaAtajos = document.getElementById('atajos');
  const btnAyuda = document.getElementById('ayuda-btn');
  const dialogoAyuda = document.getElementById('ayuda');
  const elAnuncios = document.getElementById('anuncios');

  // ---------------------------------------------------------------
  // 2. Constantes
  // ---------------------------------------------------------------

  /**
   * Columnas en orden de izquierda a derecha. Moverse a la izquierda o a
   * la derecha es, simplemente, restar o sumar 1 a la posición en este array.
   * @type {string[]}
   */
  const COLUMNAS = ['pendiente', 'curso', 'hecha'];

  /** Nombre legible de cada columna, para mensajes y etiquetas. */
  const NOMBRES = { pendiente: 'Pendiente', curso: 'En curso', hecha: 'Hecha' };

  /** Milisegundos sin escribir que espera el filtro antes de filtrar. */
  const ESPERA_FILTRO_MS = 300;

  // ---------------------------------------------------------------
  // 3. Estado (R3)
  // Las tareas viven en un array: es la ÚNICA fuente de verdad. El
  // tablero que se ve es solo su reflejo, así nunca se desincroniza.
  // ---------------------------------------------------------------

  /**
   * Lista de tareas. Cada una es { id, texto, columna }.
   * @type {{id: number, texto: string, columna: string}[]}
   */
  let tareas = [
    { id: 1, texto: 'Leer la UT6', columna: 'hecha' },
    { id: 2, texto: 'Hacer los ejercicios 1-4', columna: 'curso' },
    { id: 3, texto: 'Entregar la práctica', columna: 'pendiente' },
  ];

  /**
   * Siguiente id libre. Se calcula a partir del mayor id existente para que
   * cada tarea tenga un id único aunque más adelante se borren tareas.
   * @type {number}
   */
  let siguienteId = Math.max(0, ...tareas.map((t) => t.id)) + 1;

  /**
   * Texto del filtro, ya normalizado (minúsculas y sin tildes). También es
   * estado: render() lo consulta para saber qué tarjetas mostrar.
   * @type {string}
   */
  let textoFiltro = '';

  // ---------------------------------------------------------------
  // 4. Utilidades
  // ---------------------------------------------------------------

  /**
   * Pasa un texto a minúsculas y le quita las tildes, para que el filtro no
   * distinga "Práctica" de "practica".
   * @param {string} texto Texto original.
   * @returns {string}
   */
  function normalizar(texto) {
    // normalize('NFD') separa cada letra de su tilde; el rango \u0300-\u036f
    // son las tildes sueltas, que se eliminan.
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  /**
   * Devuelve una versión de fn que solo se ejecuta cuando pasan ms
   * milisegundos sin que se vuelva a llamar (antirrebote, R4).
   * @param {Function} fn Función cuya ejecución se retrasa.
   * @param {number} ms Milisegundos de espera.
   * @returns {Function} Nueva función con antirrebote.
   */
  function antirrebote(fn, ms) {
    // El identificador del temporizador vive en la clausura, fuera de la
    // función devuelta: así cada llamada puede cancelar el temporizador que
    // programó la anterior.
    let temporizador;
    return (...args) => {
      clearTimeout(temporizador);
      temporizador = setTimeout(() => fn(...args), ms);
    };
  }

  /**
   * Cuenta cuántas tareas hay en cada columna (sin tener en cuenta el filtro).
   * @returns {{pendiente: number, curso: number, hecha: number}}
   */
  function contar() {
    const conteo = { pendiente: 0, curso: 0, hecha: 0 };
    tareas.forEach((t) => {
      conteo[t.columna] += 1;
    });
    return conteo;
  }

  // ---------------------------------------------------------------
  // 5. Render (R3) y botones de la tarjeta (R2, R7)
  // ---------------------------------------------------------------

  /**
   * Crea un botón de acción de una tarjeta.
   * @param {string} accion Valor de data-accion ('izquierda', 'derecha', 'borrar').
   * @param {string} simbolo Símbolo que se ve en el botón.
   * @param {string} etiqueta aria-label descriptivo (R7): un símbolo solo no
   *   dice nada a un lector de pantalla.
   * @param {boolean} deshabilitado true si la acción no tiene sentido (R2).
   * @returns {HTMLButtonElement}
   */
  function crearBoton(accion, simbolo, etiqueta, deshabilitado) {
    const boton = document.createElement('button');
    // type="button" evita que el botón actúe como "enviar" en un formulario.
    boton.type = 'button';
    boton.dataset.accion = accion;
    boton.setAttribute('aria-label', etiqueta);
    boton.disabled = deshabilitado;

    // El símbolo se oculta al lector de pantalla: ya lo describe el aria-label.
    const icono = document.createElement('span');
    icono.setAttribute('aria-hidden', 'true');
    icono.textContent = simbolo;
    boton.append(icono);
    return boton;
  }

  /**
   * Crea el <li> de una tarea con sus tres botones.
   * @param {{id: number, texto: string, columna: string}} tarea Tarea a pintar.
   * @returns {HTMLLIElement}
   */
  function crearTarjeta(tarea) {
    const li = document.createElement('li');
    li.className = 'tarjeta';
    // El id queda en el DOM para identificar la tarjeta al pulsar un botón,
    // sin depender de su posición.
    li.dataset.id = tarea.id;

    const texto = document.createElement('span');
    // textContent y no innerHTML: lo que escribe el usuario nunca se
    // interpreta como HTML.
    texto.textContent = tarea.texto;

    const posicion = COLUMNAS.indexOf(tarea.columna);
    const acciones = document.createElement('div');
    acciones.className = 'acciones';
    acciones.append(
      // En la primera columna no se puede ir a la izquierda y en la última
      // no se puede ir a la derecha: esos botones salen deshabilitados.
      crearBoton('izquierda', '←',
        `Mover «${tarea.texto}» a la columna anterior`, posicion === 0),
      crearBoton('derecha', '→',
        `Mover «${tarea.texto}» a la columna siguiente`, posicion === COLUMNAS.length - 1),
      crearBoton('borrar', '✕', `Borrar «${tarea.texto}»`, false)
    );

    li.append(texto, acciones);
    return li;
  }

  /**
   * Pinta el tablero completo a partir del array de tareas y del filtro.
   * Es la única función que modifica lo que se ve del tablero.
   * @returns {void}
   */
  function render() {
    COLUMNAS.forEach((columna) => {
      const lista = tablero.querySelector(`[data-columna="${columna}"] ul`);

      // Se construye todo en un fragmento y se inserta de una vez: así el
      // navegador repinta una sola vez por columna.
      const fragmento = document.createDocumentFragment();
      tareas
        .filter((t) => t.columna === columna)
        // includes('') es siempre true, así que sin filtro se ven todas.
        .filter((t) => normalizar(t.texto).includes(textoFiltro))
        .forEach((t) => fragmento.append(crearTarjeta(t)));

      // replaceChildren vacía la lista y pone las tarjetas nuevas en un
      // solo paso, sin dejar tarjetas antiguas duplicadas.
      lista.replaceChildren(fragmento);
    });
  }

  // ---------------------------------------------------------------
  // 6. Evento personalizado (R6)
  // ---------------------------------------------------------------

  /**
   * Repinta el tablero y avisa del cambio con el evento "tablero:cambia".
   * Quien llama no sabe quién escucha: el productor y los consumidores no se
   * conocen entre sí.
   * @param {string} mensaje Texto que describe el cambio (vacío al arrancar).
   * @returns {void}
   */
  function notificar(mensaje) {
    render();
    tablero.dispatchEvent(new CustomEvent('tablero:cambia', {
      // bubbles: true hace que el evento suba hasta document, donde lo
      // escuchan los consumidores. Sin esto solo lo oiría #tablero.
      bubbles: true,
      // La información viaja en detail; los consumidores no leen el array.
      detail: { mensaje, conteo: contar() },
    }));
  }

  /**
   * Consumidor 1: actualiza el número de tareas de cada columna.
   * @param {CustomEvent} e Evento tablero:cambia.
   * @returns {void}
   */
  function actualizarContadores(e) {
    document.querySelectorAll('[data-contador]').forEach((span) => {
      span.textContent = e.detail.conteo[span.dataset.contador];
    });
  }

  /**
   * Consumidor 2: anuncia el cambio en la región aria-live.
   * @param {CustomEvent} e Evento tablero:cambia.
   * @returns {void}
   */
  function anunciar(e) {
    // Al arrancar el mensaje viene vacío: no se anuncia nada para no
    // molestar a quien usa lector de pantalla nada más cargar la página.
    if (e.detail.mensaje) {
      elAnuncios.textContent = e.detail.mensaje;
    }
  }

  // ---------------------------------------------------------------
  // 7. Manejadores del tablero (R1, R2)
  // Todos hacen lo mismo: cambiar el array y llamar a notificar().
  // ---------------------------------------------------------------

  /**
   * Envío del formulario (R1): valida el texto y añade la tarea a Pendiente.
   * @param {SubmitEvent} e Evento submit.
   * @returns {void}
   */
  function alAnadir(e) {
    // Lo primero: sin esto el navegador recargaría la página.
    e.preventDefault();

    // trim() quita los espacios: un texto de solo espacios cuenta como vacío.
    const texto = campoNueva.value.trim();

    if (texto === '') {
      // #error tiene role="alert", así que el lector de pantalla lo anuncia
      // en cuanto cambia el texto.
      elError.textContent = 'Escribe el texto de la tarea.';
      // El foco vuelve al campo para corregir sin usar el ratón.
      campoNueva.focus();
      return;
    }

    // Se limpia el error anterior para que no quede un aviso obsoleto.
    elError.textContent = '';

    tareas.push({ id: siguienteId, texto, columna: 'pendiente' });
    siguienteId += 1;

    formTarea.reset();
    campoNueva.focus();
    notificar(`Tarea «${texto}» añadida a Pendiente`);
  }

  /**
   * Devuelve el foco a un botón de la tarjeta tras repintar. Al repintar se
   * crean elementos nuevos y el navegador pierde el foco; sin esto, quien usa
   * el teclado tendría que volver a navegar desde el principio.
   * @param {number} id Id de la tarea.
   * @param {string} accion Acción cuyo botón debería recibir el foco.
   * @returns {void}
   */
  function restaurarFoco(id, accion) {
    const tarjeta = tablero.querySelector(`[data-id="${id}"]`);
    // Si el filtro oculta la tarjeta, no hay nada a lo que dar el foco.
    if (!tarjeta) {
      return;
    }
    // Si el botón ya no está disponible (por ejemplo, → en la última
    // columna), el foco pasa al primer botón que sí lo esté.
    const boton = tarjeta.querySelector(`[data-accion="${accion}"]:not(:disabled)`)
      || tarjeta.querySelector('[data-accion]:not(:disabled)');
    if (boton) {
      boton.focus();
    }
  }

  /**
   * Mueve una tarea a la columna anterior o siguiente.
   * @param {{id: number, texto: string, columna: string}} tarea Tarea a mover.
   * @param {number} paso -1 para la izquierda, +1 para la derecha.
   * @param {string} accion Acción pulsada, para devolverle el foco.
   * @returns {void}
   */
  function mover(tarea, paso, accion) {
    const destino = COLUMNAS.indexOf(tarea.columna) + paso;
    // Defensa: el botón ya sale deshabilitado en los extremos, pero se
    // comprueba por si se activara desde la consola.
    if (destino < 0 || destino >= COLUMNAS.length) {
      return;
    }
    tarea.columna = COLUMNAS[destino];
    notificar(`«${tarea.texto}» movida a ${NOMBRES[tarea.columna]}`);
    restaurarFoco(tarea.id, accion);
  }

  /**
   * Borra una tarea.
   * @param {{id: number, texto: string, columna: string}} tarea Tarea a borrar.
   * @returns {void}
   */
  function borrar(tarea) {
    // filter crea un array nuevo sin la tarea borrada.
    tareas = tareas.filter((t) => t.id !== tarea.id);
    notificar(`«${tarea.texto}» borrada`);
    // La tarjeta ya no existe: el foco va al campo de nueva tarea, un lugar
    // predecible, en vez de perderse al principio de la página.
    campoNueva.focus();
  }

  /**
   * Manejador único de click en el tablero (R2, delegación de eventos).
   * Patrón: localizar → salir si no es nuestro → despachar según la acción.
   * @param {MouseEvent} e Evento click.
   * @returns {void}
   */
  function alPulsarTablero(e) {
    // Localizar: closest sube desde el elemento pulsado hasta el botón, aunque
    // se pulse el símbolo que hay dentro.
    const boton = e.target.closest('[data-accion]');

    // Salir si no es nuestro: el clic fue en el texto o en un hueco.
    if (!boton || !tablero.contains(boton)) {
      return;
    }

    // Se busca la tarea por su id, que está en la tarjeta que contiene el botón.
    const id = Number(boton.closest('.tarjeta').dataset.id);
    const tarea = tareas.find((t) => t.id === id);
    if (!tarea) {
      return;
    }

    // Despachar según el valor de data-accion del botón.
    switch (boton.dataset.accion) {
      case 'izquierda':
        mover(tarea, -1, 'izquierda');
        break;
      case 'derecha':
        mover(tarea, 1, 'derecha');
        break;
      case 'borrar':
        borrar(tarea);
        break;
    }
  }

  // ---------------------------------------------------------------
  // 8. Filtro con antirrebote (R4)
  // ---------------------------------------------------------------

  /**
   * Aplica el filtro: guarda el texto normalizado y repinta.
   * Es el trabajo "caro" que se retrasa con el antirrebote.
   * @param {string} valor Texto escrito en el campo de filtro.
   * @returns {void}
   */
  function aplicarFiltro(valor) {
    textoFiltro = normalizar(valor.trim());
    render();
  }

  /** Versión de aplicarFiltro que solo se ejecuta tras 300 ms sin escribir. */
  const aplicarFiltroConEspera = antirrebote(aplicarFiltro, ESPERA_FILTRO_MS);

  /**
   * Cada pulsación en el campo de filtro programa (o reprograma) el filtrado.
   * @param {Event} e Evento input.
   * @returns {void}
   */
  function alEscribirFiltro(e) {
    aplicarFiltroConEspera(e.target.value);
  }

  // ---------------------------------------------------------------
  // 9. Atajos de teclado (R5)
  // ---------------------------------------------------------------

  /**
   * Atajos globales: n enfoca la nueva tarea, / enfoca el filtro y ? abre
   * la ayuda.
   * @param {KeyboardEvent} e Evento keydown.
   * @returns {void}
   */
  function alPulsarTecla(e) {
    // WCAG 2.1.4: los atajos de una sola tecla se pueden desactivar. Quien
    // usa dictado por voz o tiene el teclado limitado los activaría sin querer.
    if (!casillaAtajos.checked) {
      return;
    }

    // Si se está escribiendo en un campo, las teclas son texto, no atajos.
    if (e.target.matches('input, textarea, select, [contenteditable]')) {
      return;
    }

    // Con Ctrl, Alt o Meta pulsadas la combinación es del navegador
    // (por ejemplo Ctrl+N). Shift no se mira: "?" se escribe con Shift.
    if (e.ctrlKey || e.altKey || e.metaKey) {
      return;
    }

    // Con el cuadro de ayuda abierto el resto de la página no responde.
    if (dialogoAyuda.open) {
      return;
    }

    switch (e.key) {
      case 'n':
        // preventDefault es necesario: si no, tras mover el foco la propia
        // "n" se escribiría dentro del campo recién enfocado.
        e.preventDefault();
        campoNueva.focus();
        break;
      case '/':
        // Aquí también: además evita la "búsqueda rápida" de Firefox.
        e.preventDefault();
        campoFiltro.focus();
        break;
      case '?':
        e.preventDefault();
        // showModal abre el <dialog> como modal: atrapa el foco, se cierra
        // con Esc y devuelve el foco al cerrarse, sin escribir nada más.
        dialogoAyuda.showModal();
        break;
    }
  }

  // ---------------------------------------------------------------
  // 10. Registro de eventos
  // ---------------------------------------------------------------

  /**
   * Registra todos los manejadores en un solo sitio, para ver de un
   * vistazo qué eventos se escuchan y dónde.
   * @returns {void}
   */
  function init() {
    // Productor: un único manejador de click en el tablero (R2).
    tablero.addEventListener('click', alPulsarTablero);

    formTarea.addEventListener('submit', alAnadir);
    campoFiltro.addEventListener('input', alEscribirFiltro);

    // El teclado actúa donde está el foco, no sobre un elemento concreto.
    document.addEventListener('keydown', alPulsarTecla);

    // El botón de ayuda es la alternativa al atajo "?" para quien usa ratón.
    btnAyuda.addEventListener('click', () => dialogoAyuda.showModal());

    // Consumidores de tablero:cambia (R6): escuchan en document, sin conocer
    // al productor.
    document.addEventListener('tablero:cambia', actualizarContadores);
    document.addEventListener('tablero:cambia', anunciar);

    // Estado inicial: pinta el tablero y rellena los contadores. El mensaje
    // vacío evita anunciar nada al cargar.
    notificar('');
  }

  init();
});