/**
 * Ejercicio 8 · Centro de avisos
 * Autor/a: Jianing Xu Yang
 * Qué hace este fichero:
 * Simula un centro de avisos basado en eventos personalizados. Los botones
 * de los módulos PRODUCEN el evento "aviso:nuevo" sin saber quién lo escucha.
 * Varios CONSUMIDORES escuchan en document: un contador, una lista y una
 * región aria-live. Todos se registran con la signal de un AbortController,
 * de modo que "Silenciar avisos" los retira de golpe y "Reactivar avisos"
 * los vuelve a registrar con un controlador nuevo.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ---------------------------------------------------------------
  // 1. Referencias al DOM
  // ---------------------------------------------------------------
  const modulos = document.getElementById('modulos');
  const elContador = document.getElementById('contador');
  const elPrimera = document.getElementById('primera');
  const elAvisos = document.getElementById('avisos');
  const elLector = document.getElementById('lector');
  const btnSilenciar = document.getElementById('silenciar');

  // ---------------------------------------------------------------
  // 2. Estado
  // ---------------------------------------------------------------

  /**
   * Avisos recibidos por el contador. Vive fuera de registrarConsumidores
   * para no perderse al silenciar y reactivar.
   */
  let totalAvisos = 0;

  /**
   * Controlador que agrupa los consumidores activos. Vale null cuando los
   * avisos están silenciados.
   * @type {AbortController|null}
   */
  let controlador = null;

  // ---------------------------------------------------------------
  // 3. Productor
  // ---------------------------------------------------------------

  /**
   * Manejador único de click en los módulos (delegación de eventos).
   * Lanza el evento personalizado "aviso:nuevo" con los datos del botón.
   * @param {MouseEvent} e Evento click.
   * @returns {void}
   */
  function alPulsarModulo(e) {
    // Localizar el botón aunque se pulse algo que haya dentro de él.
    const boton = e.target.closest('button[data-tipo]');
    if (!boton || !modulos.contains(boton)) {
      return;
    }

    // Los data-* del botón dan el tipo y el texto del aviso.
    const { tipo, texto } = boton.dataset;
    const hora = new Date().toLocaleTimeString('es-ES');

    // CustomEvent crea un evento propio. Los datos viajan en detail.
    // bubbles: true hace que el evento suba por el árbol hasta document,
    // donde lo escuchan los consumidores. Sin eso, solo lo oiría el botón.
    boton.dispatchEvent(new CustomEvent('aviso:nuevo', {
      bubbles: true,
      detail: { tipo, texto, hora },
    }));
  }

  // ---------------------------------------------------------------
  // 4. Consumidores
  // Cada uno hace una sola cosa y no sabe nada de los demás ni de los
  // botones que producen el evento.
  // ---------------------------------------------------------------

  /**
   * Consumidor 1: suma uno al contador de avisos.
   * @returns {void}
   */
  function actualizarContador() {
    totalAvisos++;
    elContador.textContent = totalAvisos;
  }

  /**
   * Consumidor 2: añade el aviso a la lista, el más reciente arriba.
   * @param {CustomEvent} e Evento aviso:nuevo.
   * @returns {void}
   */
  function anadirALista(e) {
    const { tipo, texto, hora } = e.detail;
    const li = document.createElement('li');
    // textContent y no innerHTML: el texto se muestra tal cual.
    li.textContent = `${hora} · ${tipo}: ${texto}`;
    // prepend coloca el elemento al principio de la lista.
    elAvisos.prepend(li);
  }

  /**
   * Consumidor 3: anuncia el aviso en la región aria-live.
   * @param {CustomEvent} e Evento aviso:nuevo.
   * @returns {void}
   */
  function anunciar(e) {
    // Los lectores de pantalla leen en voz alta los cambios de esta región.
    elLector.textContent = `Nuevo aviso de ${e.detail.tipo}: ${e.detail.texto}`;
  }

  /**
   * Consumidor con once: muestra el mensaje de "primera vez".
   * @returns {void}
   */
  function mostrarPrimera() {
    elPrimera.hidden = false;
  }

  /**
   * Registra todos los consumidores con la misma signal.
   * Se reutiliza para registrarlos al cargar y al reactivar los avisos.
   * @param {AbortSignal} signal Señal de un AbortController: al abortarla,
   *   se retiran de golpe todos los manejadores registrados con ella.
   * @returns {void}
   */
  function registrarConsumidores(signal) {
    // Los consumidores escuchan en document: el evento llega hasta allí
    // porque el productor lo lanzó con bubbles: true.
    document.addEventListener('aviso:nuevo', actualizarContador, { signal });
    document.addEventListener('aviso:nuevo', anadirALista, { signal });
    document.addEventListener('aviso:nuevo', anunciar, { signal });

    // once: true hace que el manejador se ejecute una sola vez y se retire
    // solo. Se combina con signal por si se silencia antes del primer aviso.
    document.addEventListener('aviso:nuevo', mostrarPrimera, { once: true, signal });
  }

  // ---------------------------------------------------------------
  // 5. Silenciar y reactivar
  // ---------------------------------------------------------------

  /**
   * Alterna entre avisos activos y silenciados con el mismo botón.
   * @returns {void}
   */
  function alternarSilencio() {
    if (controlador) {
      // Silenciar: abort() retira todos los consumidores a la vez.
      controlador.abort();
      // Se pone a null: un controlador abortado no se puede reutilizar.
      controlador = null;
      btnSilenciar.textContent = 'Reactivar avisos';
      elLector.textContent = 'Avisos silenciados';
    } else {
      // Reactivar: se crea un controlador NUEVO y se registra todo otra vez.
      controlador = new AbortController();
      registrarConsumidores(controlador.signal);
      btnSilenciar.textContent = 'Silenciar avisos';
      elLector.textContent = 'Avisos reactivados';
    }
  }

  // ---------------------------------------------------------------
  // 6. Registro de eventos
  // ---------------------------------------------------------------

  /**
   * Registra todos los manejadores en un solo sitio.
   * @returns {void}
   */
  function init() {
    // El productor no usa signal: sigue lanzando eventos aunque se silencie.
    // Lo que se silencia es la escucha, no la emisión.
    modulos.addEventListener('click', alPulsarModulo);
    btnSilenciar.addEventListener('click', alternarSilencio);

    // Al cargar, los avisos están activos.
    controlador = new AbortController();
    registrarConsumidores(controlador.signal);
  }

  init();
});