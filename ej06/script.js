/**
 * Ejercicio 6 · Autoguardado de apuntes
 * Autor/a: Jianing Xu Yang
 * Qué hace este fichero:
 * Cuenta cada pulsación del textarea y guarda los apuntes solo cuando el
 * usuario deja de escribir 800 ms (antirrebote). Un botón permite guardar
 * al momento, cancelando el guardado que estuviera pendiente. Si el texto
 * no ha cambiado desde el último guardado, no cuenta como guardado.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ---------------------------------------------------------------
  // 1. Referencias al DOM
  // ---------------------------------------------------------------
  const apuntes = document.getElementById('apuntes');
  const btnGuardarYa = document.getElementById('guardar-ya');
  const elPulsaciones = document.getElementById('n-input');
  const elGuardados = document.getElementById('n-guardados');
  const elEstado = document.getElementById('estado');

  /** Milisegundos sin escribir que hay que esperar antes de guardar. */
  const ESPERA_MS = 800;

  // ---------------------------------------------------------------
  // 2. Estado
  // ---------------------------------------------------------------

  /** Número de eventos input recibidos (uno por pulsación). */
  let pulsaciones = 0;

  /** Número de veces que se ha guardado de verdad. */
  let guardados = 0;

  /**
   * Último texto guardado. Se inicia con el contenido actual porque algunos
   * navegadores restauran el textarea al recargar la página.
   */
  let textoGuardado = apuntes.value;

  /**
   * Identificador del temporizador pendiente. Vive FUERA de los manejadores
   * para que cada evento pueda cancelar el temporizador que programó el
   * anterior.
   */
  let temporizador;

  // ---------------------------------------------------------------
  // 3. Funciones
  // ---------------------------------------------------------------

  /**
   * Escribe un mensaje en la región aria-live, solo si es distinto del que
   * ya hay. Así no se vuelve a anunciar el mismo texto a un lector de
   * pantalla en cada pulsación.
   * @param {string} mensaje Texto a mostrar.
   * @returns {void}
   */
  function mostrarEstado(mensaje) {
    if (elEstado.textContent !== mensaje) {
      elEstado.textContent = mensaje;
    }
  }

  /**
   * Guarda los apuntes (el trabajo "caro" que se retrasa).
   * Sirve tanto para el temporizador como para el botón "Guardar ahora".
   * @returns {void}
   */
  function guardar() {
    // Cancelar siempre lo pendiente: si se llega desde el botón, evita que
    // el temporizador guarde por segunda vez. Si se llega desde el propio
    // temporizador, cancelarlo ya ejecutado no tiene efecto.
    clearTimeout(temporizador);

    // Si el texto es el mismo que la última vez (por ejemplo, el usuario
    // escribió una letra y la borró), no hay nada nuevo que guardar.
    if (apuntes.value === textoGuardado) {
      mostrarEstado('Sin cambios');
      return;
    }

    textoGuardado = apuntes.value;
    guardados++;
    elGuardados.textContent = guardados;

    // es-ES da la hora en formato 24 h: HH:MM:SS.
    const hora = new Date().toLocaleTimeString('es-ES');
    mostrarEstado(`Guardado a las ${hora}`);
  }

  // ---------------------------------------------------------------
  // 4. Manejadores
  // ---------------------------------------------------------------

  /**
   * Se ejecuta en cada pulsación: hace el trabajo barato al momento y
   * reprograma el trabajo caro.
   * @returns {void}
   */
  function alEscribir() {
    // Barato: se hace en cada evento.
    pulsaciones++;
    elPulsaciones.textContent = pulsaciones;
    mostrarEstado('Cambios sin guardar…');

    // Caro: antirrebote. Cada pulsación cancela el guardado programado por
    // la anterior y programa uno nuevo; solo llega a ejecutarse el último,
    // cuando pasan ESPERA_MS sin que se escriba nada.
    clearTimeout(temporizador);
    temporizador = setTimeout(guardar, ESPERA_MS);
  }

  // ---------------------------------------------------------------
  // 5. Registro de eventos
  // ---------------------------------------------------------------

  /**
   * Registra todos los manejadores en un solo sitio.
   * @returns {void}
   */
  function init() {
    // input y no keydown: input también salta al pegar, cortar o deshacer,
    // y no cuenta teclas que no cambian el texto (flechas, Mayús…).
    apuntes.addEventListener('input', alEscribir);

    // Se pasa la función sin paréntesis para que se ejecute en cada clic.
    btnGuardarYa.addEventListener('click', guardar);
  }

  init();
});