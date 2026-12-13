/**
 * Ejercicio 1 · Marcador de baloncesto
 * Autor/a: Jianing Xu Yang
 * Qué hace este fichero: 
 * Gestiona el marcador de un partido. Los botones +1, +2 y +3 suman puntos
 * al equipo local o visitante, "Deshacer" retira la última canasta y
 * "Reiniciar" pone el partido a cero. El equipo que va por delante se
 * resalta con la clase "gana".
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Referencias al DOM
  // Se buscan una sola vez: reutilizar variables es más barato que consultar el DOM en cada clic.

  const elLocal = document.getElementById('local');
  const elVisitante = document.getElementById('visitante');
  const seccionLocal = document.getElementById('equipo-local');
  const seccionVisitante = document.getElementById('equipo-visitante');
  const btnDeshacer = document.getElementById('deshacer');
  const btnReiniciar = document.getElementById('reiniciar');
  const elAviso = document.getElementById('aviso');

  // 2. Estado
  // El estado vive en variables, no en el DOM. Así hay una única fuente de verdad y la página nunca se desincroniza

  // Puntos de cada equipo.
  const puntos = { local: 0, visitante: 0 };

  //Canastas anotadas, en orden. Cada elemento es { equipo, puntos }.
  //Es una pila: la última canasta es la primera que se deshace (pop).

  const historial = [];

  /**
 * Dibuja el estado actual en la página.
 * Es la función que modifica lo que se ve, es decir, los manejadores solo
 * cambian el estado y llaman a pintar().
 * @returns {void}
 */

  function pintar() {
    // textContent y no innerHTML: es texto plano, más seguro y suficiente.
    elLocal.textContent = puntos.local;
    elVisitante.textContent = puntos.visitante;

    // toggle(clase, condición) añade o quita la clase según la condición.
    // Si hay empate, ninguno de los dos gana.
    seccionLocal.classList.toggle('gana', puntos.local > puntos.visitante);
    seccionVisitante.classList.toggle('gana', puntos.visitante > puntos.local);

    // No se puede deshacer lo que no existe.
    btnDeshacer.disabled = historial.length === 0;
  }

  // 4. Manejadores

  /**
   * Suma una canasta al equipo del botón pulsado.
   * Los datos salen de los atributos data-equipo y data-puntos del botón.
   * @param {MouseEvent} e Evento click del botón.
   * @returns {void}
   */

  function anotar(e) {
    // currentTarget es el botón donde se registró el manejador. Se usa en
    // vez de target porque target podría ser un hijo del botón.
    const boton = e.currentTarget;

    const equipo = boton.dataset.equipo;
    // Los data-* siempre son texto: sin Number(), "2" + 1 daría "21".
    const valor = Number(boton.dataset.puntos);

    puntos[equipo] += valor;
    historial.push({ equipo, puntos: valor });

    elAviso.textContent = `${equipo === 'local' ? 'Local' : 'Visitante'} anota ${valor}. ` +
      `Marcador: ${puntos.local} a ${puntos.visitante}.`;
    pintar();
  }

  /**
   * Retira la última canasta del historial y la resta del equipo.
   * @returns {void}
   */

  function deshacer() {
    // pop() devuelve el último elemento y lo quita del array; si está
    // vacío devuelve undefined, así que se comprueba por seguridad.
    const ultima = historial.pop();
    if (!ultima) {
      return;
    }

    puntos[ultima.equipo] -= ultima.puntos;
    elAviso.textContent = `Canasta deshecha. Marcador: ${puntos.local} a ${puntos.visitante}.`;
    pintar();
  }

  /**
   * Pone el partido a cero y vacía el historial.
   * @returns {void}
   */

  function reiniciar() {
    puntos.local = 0;
    puntos.visitante = 0;
    // length = 0 vacía el array manteniendo la misma referencia (es const).
    historial.length = 0;

    elAviso.textContent = 'Partido reiniciado.';
    pintar();
  }

  // 5. Registro de eventos
  // Los seis botones hacen lo mismo con datos distintos, así que se registran en un bucle en lugar de repetir seis líneas.
  // Se pasa la función sin paréntesis para que se ejecute en cada clic.

  document.querySelectorAll('[data-puntos]').forEach((boton) => {
    boton.addEventListener('click', anotar);
  });

  btnDeshacer.addEventListener('click', deshacer);
  btnReiniciar.addEventListener('click', reiniciar);

  // 6. Estado inicial
  // Se pinta una vez al cargar para que "Deshacer" empiece deshabilitado.

  pintar();
});
