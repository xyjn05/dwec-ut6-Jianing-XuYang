/**
 * Ejercicio 5 · Películas favoritas
 * Autor/a: Jianing Xu Yang
 * Qué hace este fichero:
 * Gestiona una lista de películas con tres acciones por película: marcar
 * como favorita, subir un puesto y quitar. Usa delegación de eventos: un
 * único manejador de click en la <ul> atiende a todos los botones, también
 * a los de las películas que se añaden después con el formulario.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ---------------------------------------------------------------
  // 1. Referencias al DOM
  // ---------------------------------------------------------------
  const lista = document.getElementById('peliculas');
  const form = document.getElementById('form-peli');
  const campoTitulo = document.getElementById('titulo');
  const elFavoritas = document.getElementById('favoritas');

  // ---------------------------------------------------------------
  // 2. Funciones auxiliares
  // ---------------------------------------------------------------

  /**
   * Recalcula y muestra cuántas películas son favoritas.
   * Se cuenta leyendo el DOM (la clase "fav") en lugar de llevar una
   * variable aparte, porque así nunca puede desincronizarse.
   * @returns {void}
   */
  function actualizarContador() {
    elFavoritas.textContent = lista.querySelectorAll('li.fav').length;
  }

  /**
   * Crea un botón de acción para una película.
   * @param {string} accion Valor de data-accion ('favorita', 'subir', 'quitar').
   * @param {string} contenido Texto o símbolo que muestra el botón.
   * @param {string} [etiqueta] aria-label para botones que solo tienen un
   *   símbolo; se omite si el texto del botón ya se entiende solo.
   * @returns {HTMLButtonElement}
   */
  function crearBoton(accion, contenido, etiqueta) {
    const boton = document.createElement('button');
    // type="button" evita que el botón actúe como "enviar" si algún día
    // se coloca dentro de un formulario.
    boton.type = 'button';
    boton.dataset.accion = accion;

    if (etiqueta) {
      // Un símbolo (↑, ✕) no dice nada a un lector de pantalla: el
      // aria-label da el nombre accesible y el símbolo se oculta.
      boton.setAttribute('aria-label', etiqueta);
      const simbolo = document.createElement('span');
      simbolo.setAttribute('aria-hidden', 'true');
      simbolo.textContent = contenido;
      boton.append(simbolo);
    } else {
      boton.textContent = contenido;
    }
    return boton;
  }

  /**
   * Crea un <li> de película con sus tres botones.
   * @param {string} titulo Título de la película.
   * @returns {HTMLLIElement}
   */
  function crearPelicula(titulo) {
    const li = document.createElement('li');

    const nombre = document.createElement('span');
    // textContent y no innerHTML: el título del usuario nunca se
    // interpreta como HTML.
    nombre.textContent = titulo;

    const favorita = crearBoton('favorita', 'Favorita');
    // Un botón que se activa y desactiva indica su estado con aria-pressed.
    favorita.setAttribute('aria-pressed', 'false');

    li.append(
      nombre,
      favorita,
      crearBoton('subir', '↑', `Subir ${titulo}`),
      crearBoton('quitar', '✕', `Quitar ${titulo}`)
    );
    return li;
  }

  // ---------------------------------------------------------------
  // 3. Acciones de la lista
  // Cada una recibe la fila (li) y el botón pulsado.
  // ---------------------------------------------------------------

  /**
   * Alterna el estado de favorita de una película.
   * @param {HTMLLIElement} fila Película afectada.
   * @param {HTMLButtonElement} boton Botón "Favorita" pulsado.
   * @returns {void}
   */
  function alternarFavorita(fila, boton) {
    // toggle devuelve true si la clase quedó puesta y false si se quitó,
    // justo el valor que necesita aria-pressed.
    const esFavorita = fila.classList.toggle('fav');
    boton.setAttribute('aria-pressed', String(esFavorita));
  }

  /**
   * Sube una película un puesto, salvo que ya sea la primera.
   * @param {HTMLLIElement} fila Película afectada.
   * @param {HTMLButtonElement} boton Botón "Subir" pulsado.
   * @returns {void}
   */
  function subir(fila, boton) {
    const anterior = fila.previousElementSibling;
    // En la primera fila no hay hermano anterior: no se hace nada.
    if (anterior) {
      // before() inserta la fila delante de su hermano anterior; como la
      // fila ya estaba en el DOM, se mueve en lugar de duplicarse.
      anterior.before(fila);
      // Al mover un elemento el navegador puede perder el foco: se devuelve
      // al botón para que quien usa teclado pueda seguir subiendo.
      boton.focus();
    }
  }

  /**
   * Elimina una película de la lista.
   * @param {HTMLLIElement} fila Película afectada.
   * @returns {void}
   */
  function quitar(fila) {
    fila.remove();
  }

  // ---------------------------------------------------------------
  // 4. Manejadores
  // ---------------------------------------------------------------

  /**
   * Manejador único de la lista (delegación de eventos).
   * Patrón: localizar → salir si no es nuestro → despachar según la acción.
   * @param {MouseEvent} e Evento click.
   * @returns {void}
   */
  function alPulsarLista(e) {
    // Localizar: si se pulsa el símbolo ↑ (un <span> dentro del botón),
    // e.target es el span; closest sube hasta el botón con data-accion.
    const boton = e.target.closest('[data-accion]');

    // Salir si no es nuestro: el clic fue en el título o en el hueco entre
    // botones. contains evita aceptar un data-accion que esté FUERA de la lista.
    if (!boton || !lista.contains(boton)) {
      return;
    }

    const fila = boton.closest('li');

    // Despachar según el valor de data-accion del botón.
    switch (boton.dataset.accion) {
      case 'favorita':
        alternarFavorita(fila, boton);
        break;
      case 'subir':
        subir(fila, boton);
        break;
      case 'quitar':
        quitar(fila);
        break;
    }

    // Todas las acciones pueden cambiar el número de favoritas.
    actualizarContador();
  }

  /**
   * Envío del formulario: añade una película nueva a la lista.
   * @param {SubmitEvent} e Evento submit.
   * @returns {void}
   */
  function alEnviar(e) {
    // Sin esto el navegador recargaría la página.
    e.preventDefault();

    // El atributo required no detecta un título de solo espacios, así que
    // se comprueba también aquí con trim().
    const titulo = campoTitulo.value.trim();
    if (titulo === '') {
      return;
    }

    // No se registra ningún manejador en la película nueva: la delegación
    // en la <ul> ya la cubre.
    lista.append(crearPelicula(titulo));

    form.reset();
    campoTitulo.focus();
    actualizarContador();
  }

  // ---------------------------------------------------------------
  // 5. Registro de eventos
  // ---------------------------------------------------------------

  /**
   * Registra todos los manejadores en un solo sitio.
   * @returns {void}
   */
  function init() {
    lista.addEventListener('click', alPulsarLista);
    form.addEventListener('submit', alEnviar);
    actualizarContador();
  }

  init();
});