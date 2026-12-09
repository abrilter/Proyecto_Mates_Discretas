// =====================================================
// app.js
// Controla la página: escenario elegido, pestañas y eventos.
// La vista "Prueba tu caso" está en caso.js y la de "Usar mis propios datos"
// en datos-propios.js.
// =====================================================

// Se calculan los 3 escenarios una sola vez. M = mis datos (se llena al cargar los CSV).
const ESC = {
  A: evaluarEscenario("A"),
  B: evaluarEscenario("B"),
  C: evaluarEscenario("C"),
  M: null
};

let escenarioActual = "A";
let estado = ESC.A;
let calleSeleccionada = 12;
let pestanaActual = "mapa";
let pasoDijkstra = 0;
let modoDijkstra = "ondas"; // "ondas" (por distancias) o "real" (orden de la cola de prioridad)
let anchoRango = 100;       // ancho de cada paso de "por distancias" con datos propios (metros)

// Busca una calle por id en un escenario (el id puede venir como texto desde la página)
function calleDe(esc, id) {
  return esc.calles.find(function (c) { return String(c.id) === String(id); });
}

function buscarCalle(id) {
  return calleDe(estado, id);
}

// Si la calle elegida no existe en este escenario, se elige la más urgente
function asegurarSeleccion() {
  if (!buscarCalle(calleSeleccionada)) calleSeleccionada = estado.ranking[0].id;
}

// La etiqueta toma el color de la escala amarillo → rojo en el centro de su nivel,
// así combina con las barras y con el mapa
function etiquetaNivel(nivel) {
  return "<span class='badge etiqueta-nivel' style='background:" + colorPrioridad(centroideEtiqueta(nivel)) + "'>" +
    NIVELES[nivel].texto + "</span>";
}

function textoCuadras(d) {
  return d + (d === 1 ? " cuadra" : " cuadras");
}

// Distancia con la unidad del escenario actual (cuadras o metros)
function textoDistancia(d) {
  if (d === Infinity) return "sin camino";
  if (estado.unidad === "cuadra") return textoCuadras(d);
  return Math.round(d) + " m";
}

// Nombre de un nodo: su id (en la cuadrícula es el mismo número)
function nombreNodo(n) {
  return estado.grafo.nodos[n].id;
}

// "a, b, c y 12 más"
function listaCorta(lista, maximo) {
  if (lista.length <= maximo) return lista.join(", ");
  return lista.slice(0, maximo).join(", ") + " y " + (lista.length - maximo) + " más";
}

// "hospital (cruce 0), escuela (cruce 12) y centro (cruce 24)"
function textoServicios(esc) {
  const partes = esc.servicios.map(function (s) {
    return NOMBRE_SERVICIO[s.tipo] + " (cruce " + esc.grafo.nodos[s.nodo].id + ")";
  });
  return listaCorta(partes, 6);
}

// En la cuadrícula el flujo está en veh/h; con datos propios ya está convertido a la escala 0–1000 del modelo
function unidadFlujoModelo() {
  return estado.tipo === "propia" ? " / 1000" : " veh/h";
}

// Barrita de 0 a 100 con el color de la prioridad (el número se escribe aparte, en negro)
function barraPrioridad(Q) {
  return "<div class='fondo-barra' aria-hidden='true'><div class='barra-q' style='width:" + Q + "%;background:" +
    colorPrioridad(Q) + "'></div></div>";
}

// La activación más fuerte entre todas las reglas para una calle
function alfaMaxima(c) {
  return Math.max(...c.inferencia.activaciones);
}

// Datos del grafo: se calculan una vez por escenario (con una red grande tardan un poco)
function infoGrafo() {
  if (!estado.infoGrafo) estado.infoGrafo = datosGrafo(estado.grafo);
  return estado.infoGrafo;
}

// =====================================================
// Escenarios
// =====================================================
const INFO_ESCENARIOS = {
  A: {
    nombre: "Escenario A · Datos base",
    cambia: "Nada. Son los datos originales.",
    pregunta: "¿Qué calles salen más urgentes con los datos normales?"
  },
  B: {
    nombre: "Escenario B · Más tráfico",
    cambia: "Las calles " + [...CALLES_ESCENARIO_B].sort(function (a, b) { return a - b; }).join(", ") +
      " tienen 30 % más flujo (tráfico). Lo demás queda igual.",
    pregunta: "Si una calle tiene más tráfico, ¿sube su prioridad?"
  },
  C: {
    nombre: "Escenario C · Hospital movido",
    cambia: "El hospital pasa de la esquina de arriba a la izquierda (cruce 0) a la de arriba a la derecha (cruce 4).",
    pregunta: "Si cambia la ubicación de un servicio, ¿qué calles se vuelven más o menos urgentes?"
  },
  M: {
    nombre: "Mis datos",
    cambia: "",
    pregunta: "¿Qué calles salen más urgentes en mi red?"
  }
};

function top5(esc) {
  return esc.ranking.slice(0, 5).map(function (c) { return c.id; }).join(", ");
}

function mostrarDescEscenario() {
  const info = INFO_ESCENARIOS[escenarioActual];
  let html = "";

  if (escenarioActual === "M") {
    const e = estado.escalas;
    const g = infoGrafo();
    const sinCamino = estado.calles.filter(function (c) { return c.sinCamino; });
    html += "<b>Datos:</b> " + g.nodos + " cruces y " + g.aristas + " calles, de las que " + estado.calles.length +
      " están dañadas. Servicios: " + textoServicios(estado) + ".<br>" +
      "<b>Escalas:</b> severidad " + e.sevMin + "–" + e.sevMax + " → 0–10 · flujo " + e.flujoMin + "–" + e.flujoMax +
      " → 0–1000 · proximidad con D = " + estado.D + " m.<br>" +
      "<b>Resultado:</b> las 5 calles más urgentes son " + top5(estado) + ".";
    if (sinCamino.length > 0) {
      html += "<div class='nota-modelo mt-2'><b>Atención:</b> " + sinCamino.length +
        (sinCamino.length === 1 ? " calle no tiene" : " calles no tienen") + " camino a ningún servicio (" +
        listaCorta(sinCamino.map(function (c) { return c.id; }), 15) + "). " +
        (sinCamino.length === 1 ? "Se evaluó" : "Se evaluaron") + " con proximidad 0.</div>";
    }
    html += "<div class='small mt-2'>Los escenarios B y C sólo se aplican a la red de 5 × 5.</div>";
    document.getElementById("descEscenario").innerHTML = html;
    return;
  }

  html = "<b>¿Qué cambia?</b> " + info.cambia + "<br>";

  if (escenarioActual === "A") {
    html += "<b>Resultado:</b> las 5 calles más urgentes son " + top5(ESC.A) + ".";
  } else {
    html += "<b>Resultado:</b> las 5 más urgentes eran " + top5(ESC.A) + " y ahora son <b>" + top5(estado) + "</b>." +
      "<details class='mt-1'><summary>Ver qué calles cambiaron</summary><ul class='mb-1 mt-1'>";
    for (const c of estado.calles) {
      const antes = calleDe(ESC.A, c.id);
      const dif = c.Q - antes.Q;
      if (Math.abs(dif) < 0.01) continue;
      let porque = "";
      if (antes.flujo !== c.flujo) porque = "flujo " + antes.flujo + " → " + c.flujo;
      if (antes.d !== c.d) porque = "distancia " + textoCuadras(antes.d) + " → " + textoCuadras(c.d);
      html += "<li>Calle " + c.id + " (" + porque + "): prioridad " + antes.Q.toFixed(1) + " → " + c.Q.toFixed(1) +
        " <b>" + (dif > 0 ? "▲ sube " : "▼ baja ") + Math.abs(dif).toFixed(1) + "</b>, lugar " + antes.lugar + " → " + c.lugar + "</li>";
    }
    html += "</ul>";

    // calles cuya Q no cambió pero que se mueven de lugar porque otras las rebasan
    const soloLugar = estado.calles.filter(function (c) {
      const antes = calleDe(ESC.A, c.id);
      return Math.abs(c.Q - antes.Q) < 0.01 && c.lugar !== antes.lugar;
    });
    if (soloLugar.length > 0) {
      html += "<div class='small'>Además cambian de lugar, aunque su prioridad es la misma, porque otras calles las rebasan: " +
        soloLugar.map(function (c) { return "calle " + c.id + " (lugar " + calleDe(ESC.A, c.id).lugar + " → " + c.lugar + ")"; }).join(", ") +
        ".</div>";
    }

    // calles que tienen más tráfico pero bajan: se explica para que no parezca un error
    const raras = estado.calles.filter(function (c) {
      const antes = calleDe(ESC.A, c.id);
      return c.flujo > antes.flujo && c.Q < antes.Q - 0.01;
    });
    if (raras.length > 0) {
      const detalle = raras.map(function (c) {
        return "calle " + c.id + ": α = " + alfaMaxima(calleDe(ESC.A, c.id)).toFixed(2) + " → " + alfaMaxima(c).toFixed(2);
      }).join("; ");
      html += "<div class='nota-modelo mt-2'><b>¿Por qué bajan las calles " +
        raras.map(function (c) { return c.id; }).join(" y ") + " si tienen más tráfico?</b> " +
        "Su flujo quedó entre “medio” y “alto”, donde ninguna de las dos etiquetas vale 1. " +
        "Por eso la regla más fuerte (prioridad crítica) se activa con menos fuerza (" + detalle + ") " +
        "y el centroide baja un poco. Siguen siendo de prioridad crítica. Es una limitación del modelo: " +
        "Q no siempre sube cuando sube una entrada.</div>";
    }
    html += "</details>";
  }
  document.getElementById("descEscenario").innerHTML = html;
}

// Paso 1: sólo se marca la tarjeta y se muestra una vista previa
function seleccionarEscenario(clave) {
  escenarioActual = clave;
  estado = ESC[clave];
  pasoDijkstra = 0;
  asegurarSeleccion();
  document.querySelectorAll(".escenario-card").forEach(function (t) {
    const elegida = t.dataset.escenario === clave;
    t.classList.toggle("seleccionado", elegida);
    t.setAttribute("aria-pressed", elegida ? "true" : "false");
  });
  const info = INFO_ESCENARIOS[clave];
  document.getElementById("previaEscenario").innerHTML =
    "Elegiste el <b>" + info.nombre + "</b>.<br><b>¿Qué se evalúa?</b> " + info.pregunta;
  document.getElementById("btnContinuar").textContent = "Continuar con el escenario " + clave + " →";
}

// Se llama desde datos-propios.js con la red ya evaluada
function usarMisDatos(resultado) {
  ESC.M = resultado;
  escenarioActual = "M";
  estado = resultado;
  pasoDijkstra = 0;
  INFO_ESCENARIOS.M.nombre = "Mis datos · " + resultado.nombre;
  asegurarSeleccion();
  // ancho de cada paso de "por distancias": si todas las calles miden lo mismo, una calle por paso;
  // si no, un número redondo para tener unos 8 pasos
  const g = infoGrafo();
  const finitas = resultado.dijkstra.dist.filter(function (d) { return d < Infinity; });
  anchoRango = g.pesoMin === g.pesoMax ? g.pesoMin : anchoRedondo(Math.max(...finitas) / 8);
  document.getElementById("anchoRango").value = anchoRango;
  irAExplorar();
}

// 1, 2, 5, 10, 20, 50, 100, ... (el más cercano hacia arriba)
function anchoRedondo(x) {
  if (!(x > 0)) return 1;
  const potencia = Math.pow(10, Math.floor(Math.log10(x)));
  for (const f of [1, 2, 5, 10]) if (f * potencia >= x) return f * potencia;
  return 10 * potencia;
}

function mostrarSoloVista(id) {
  for (const v of ["vistaInicio", "vistaEscenario", "vistaExplorar", "vistaCaso", "vistaDatos"]) {
    document.getElementById(v).style.display = v === id ? "block" : "none";
  }
}

// =====================================================
// Indicador de pasos: 1 Introducción, 2 Elegir escenario, 3 Explorar resultados.
// "Prueba tu caso" y "Usar mis propios datos" son opciones del paso 2.
// =====================================================
const pasosVisitados = { 1: true, 2: false, 3: false };
let escenarioExplorado = null; // lo último que se exploró en el paso 3 ("A", "B", "C" o "M")

// n = paso actual. enOpcion = true si se está en una vista aparte del paso (caso o mis datos):
// el paso se marca, pero se le puede dar clic para regresar a su pantalla principal.
function marcarPaso(n, enOpcion) {
  pasosVisitados[n] = true;
  for (let i = 1; i <= 3; i++) {
    const boton = document.getElementById("indicador" + i);
    const actual = i === n;
    const sePuedeUsar = pasosVisitados[i] && (!actual || enOpcion === true);
    boton.classList.toggle("actual", actual);
    boton.classList.toggle("visitado", sePuedeUsar);
    boton.disabled = !sePuedeUsar;
    if (actual) boton.setAttribute("aria-current", "step");
    else boton.removeAttribute("aria-current");
  }
}

function irAPaso(n) {
  if (n === 1) irAInicio();
  if (n === 2) irAEscenarios();
  if (n === 3) {
    // se regresa a lo último que se exploró (también si eran mis datos)
    if (escenarioExplorado === "M") usarMisDatos(ESC.M);
    else {
      seleccionarEscenario(escenarioExplorado);
      irAExplorar();
    }
  }
}

// Al cambiar de vista se pasa el foco a su título (para teclado y lector de pantalla)
function enfocarVista(id) {
  const titulo = document.querySelector("#" + id + " h1, #" + id + " h2");
  titulo.setAttribute("tabindex", "-1");
  titulo.focus({ preventScroll: true });
}

function cambiarVista(id) {
  mostrarSoloVista(id);
  window.scrollTo(0, 0);
  enfocarVista(id);
}

// Paso 1: introducción
function irAInicio() {
  marcarPaso(1);
  cambiarVista("vistaInicio");
}

// Paso 2: elegir escenario (desde cualquier vista)
function irAEscenarios() {
  if (escenarioActual === "M") seleccionarEscenario("A"); // los datos propios se eligen desde su vista
  marcarPaso(2);
  cambiarVista("vistaEscenario");
}

// Paso 3: explorar resultados
function irAExplorar() {
  escenarioExplorado = escenarioActual;
  marcarPaso(3);
  mostrarSoloVista("vistaExplorar");
  document.getElementById("tituloEscenario").textContent = INFO_ESCENARIOS[escenarioActual].nombre;
  // con mis datos, el botón regresa a la vista de los datos (no al escenario A)
  document.getElementById("btnCambiar").textContent =
    escenarioActual === "M" ? "← Volver a mis datos" : "← Volver a elegir escenario";
  document.getElementById("grupoAncho").style.display = estado.unidad === "m" ? "" : "none";
  mostrarDescEscenario();
  mostrarPestana(pestanaActual); // se dibuja ya visible, así las gráficas toman su tamaño
  window.scrollTo(0, 0);
  enfocarVista("vistaExplorar");
}

// Ir a "Prueba tu propio caso" (opción del paso 2; no depende del escenario)
function irACaso() {
  marcarPaso(2, true);
  mostrarSoloVista("vistaCaso");
  pintarCaso(); // está en caso.js; se dibuja ya visible para que la gráfica tome su tamaño
  window.scrollTo(0, 0);
  enfocarVista("vistaCaso");
}

// Ir a "Usar mis propios datos" (opción del paso 2: elegir los datos)
function irADatos() {
  marcarPaso(2, true);
  cambiarVista("vistaDatos");
}

// Regresar a elegir escenario (lo usan los botones "Volver")
function volverAEscenarios() {
  irAEscenarios();
}

// =====================================================
// Pestañas
// =====================================================
function mostrarPestana(nombre) {
  pestanaActual = nombre;
  document.querySelectorAll(".pestana").forEach(function (p) {
    p.classList.toggle("activa", p.id === "pestana-" + nombre);
  });
  document.querySelectorAll("#pestanas .nav-link").forEach(function (a) {
    const activa = a.dataset.pestana === nombre;
    a.classList.toggle("active", activa);
    a.setAttribute("aria-selected", activa ? "true" : "false");
    a.setAttribute("tabindex", activa ? "0" : "-1"); // con Tab se entra sólo a la activa; con flechas se cambia
  });

  // cada pestaña se dibuja cuando se abre (así las gráficas toman bien su tamaño)
  if (nombre === "mapa") pintarMapa();
  if (nombre === "calculo") pintarCalculo();
  if (nombre === "dijkstra") pintarDijkstra();
  if (nombre === "graficas") pintarGraficas();
}

// =====================================================
// Pestaña: Mapa y prioridades
// =====================================================
function pintarMapa() {
  const cv = document.getElementById("mapa");
  dibujarMapa(cv, estado, calleSeleccionada);
  const g = infoGrafo();
  cv.setAttribute("aria-label", "Mapa de la red de " + g.nodos + " cruces y " + g.aristas + " calles, con las " +
    estado.calles.length + " calles dañadas pintadas según su prioridad. La misma información está en la tabla Orden de reparación.");

  // ficha de la calle seleccionada
  const c = buscarCalle(calleSeleccionada);
  let extra = "";
  if (estado.tipo === "propia") {
    extra = "<div class='small mt-1'>Une los cruces " + c.uId + " y " + c.vId + " · Longitud: <b>" + c.longitud + " m</b>" +
      (c.costo !== null ? " · Costo: <b>" + c.costo + "</b>" : "") + "</div>" +
      "<div class='small mt-1 text-muted'>Valores originales: severidad " + c.severidadOriginal + ", flujo " + c.flujoOriginal + " " + estado.escalas.unidadFlujo + ".</div>";
  }
  document.getElementById("ficha").innerHTML =
    "<div class='d-flex justify-content-between align-items-start'>" +
    "<div><h3 class='h5 mb-1'>Calle " + c.id + "</h3>" +
    "<div class='numero-grande'>" + c.Q.toFixed(1) + "</div>" + barraPrioridad(c.Q) +
    "<small class='text-muted'>prioridad (escala de 0 a 100)</small></div>" +
    "<div class='text-end'>" + etiquetaNivel(c.nivel) + "<br><small>" + NIVELES[c.nivel].accion + "</small><br>" +
    "<b>Lugar " + c.lugar + "</b> de " + estado.calles.length + "</div></div>" +
    "<hr class='my-2'>" +
    "<div class='small'>Severidad: <b>" + c.severidad.toFixed(1) + "</b> / 10 · Flujo: <b>" + c.flujo + "</b>" + unidadFlujoModelo() + " · " +
    "Distancia a un servicio: <b>" + textoDistancia(c.d) + "</b>" +
    (c.sinCamino ? " <span class='badge bg-secondary'>sin camino a un servicio</span>" : "") + "</div>" + extra +
    "<div class='small mt-1'>Con sólo la severidad estaría en el lugar " + c.lugarBase + ".</div>" +
    "<button type='button' class='btn btn-sm btn-outline-primary mt-2' data-ir='calculo'>Ver cómo se calculó →</button>";

  // tabla con el orden de reparación
  let html = "<thead class='table-light'><tr><th>Lugar</th><th>Calle</th><th>Prioridad</th><th>Nivel</th></tr></thead><tbody>";
  for (const x of estado.ranking) {
    const sel = x.id === calleSeleccionada;
    html += "<tr data-id='" + x.id + "' class='" + (sel ? "fila-sel" : "") + "'>" +
      "<td>" + x.lugar + "</td>" +
      "<td><button type='button' class='btn btn-link btn-sm p-0 boton-calle' aria-label='Ver calle " + x.id + "'" +
      (sel ? " aria-current='true'" : "") + ">" + x.id + "</button></td>" +
      "<td><div class='d-flex align-items-center gap-2'><div class='barra' style='width:" + x.Q * 0.8 + "px;background:" +
      colorPrioridad(x.Q) + "'></div>" + x.Q.toFixed(1) + "</div></td>" +
      "<td>" + etiquetaNivel(x.nivel) + "</td></tr>";
  }
  document.getElementById("tablaOrden").innerHTML = html + "</tbody>";
}

function seleccionarCalle(id) {
  calleSeleccionada = buscarCalle(id).id; // se guarda con su tipo (número o texto)
  pintarMapa();
}

// =====================================================
// Pestaña: ¿Cómo se calcula?
// =====================================================
function pintarCalculo() {
  const c = buscarCalle(calleSeleccionada);
  const propia = estado.tipo === "propia";

  // lista de calles en el selector
  const sel = document.getElementById("selCalle");
  sel.innerHTML = [...estado.calles].sort(function (a, b) { return compararIds(a.id, b.id); }).map(function (x) {
    return "<option value='" + x.id + "'>Calle " + x.id + " (Q = " + x.Q.toFixed(1) + ")</option>";
  }).join("");
  sel.value = String(c.id);

  // 1. datos
  const e = estado.escalas;
  document.getElementById("tablaDatos").innerHTML =
    "<tr><td>Severidad (daño)</td><td>" + c.severidad.toFixed(1) + " / 10" +
    (propia ? "<br><small class='text-muted'>original " + c.severidadOriginal + " (escala " + e.sevMin + "–" + e.sevMax + ")</small>" : "") + "</td></tr>" +
    "<tr><td>Flujo (tráfico)</td><td>" + c.flujo + unidadFlujoModelo() +
    (propia ? "<br><small class='text-muted'>original " + c.flujoOriginal + " " + e.unidadFlujo + " (escala " + e.flujoMin + "–" + e.flujoMax + ")</small>" : "") + "</td></tr>" +
    "<tr><td>Distancia (Dijkstra)</td><td>" + textoDistancia(c.d) + "</td></tr>" +
    "<tr><td>Proximidad p = 100(1 − min(d, D)/D), D = " + (propia ? estado.D + " m" : textoCuadras(estado.D)) +
    "</td><td>" + c.p.toFixed(1) + " / 100</td></tr>";

  // 2. grados de pertenencia (sólo los que no son cero)
  const nombres = { S: "Severidad", F: "Flujo", P: "Proximidad" };
  let html = "";
  for (const k of ["S", "F", "P"]) {
    const g = c.inferencia.grados[k];
    const partes = [];
    for (const et in g) {
      if (g[et] > 0) partes.push(et + " <b>" + Math.round(g[et] * 100) + "%</b>");
    }
    html += "<tr><td>" + nombres[k] + "</td><td>" + partes.join("<br>") + "</td></tr>";
  }
  document.getElementById("tablaGrados").innerHTML = html;

  // 3. reglas activadas (de la más fuerte a la más débil)
  const activas = [];
  c.inferencia.activaciones.forEach(function (alfa, i) {
    if (alfa > 0) activas.push({ i: i, alfa: alfa });
  });
  activas.sort(function (a, b) { return b.alfa - a.alfa; });
  document.getElementById("listaReglas").innerHTML = activas.map(function (r) {
    return "<li class='mb-2'>" + textoRegla(r.i) + "<br><span class='text-muted'>se cumple al " +
      Math.round(r.alfa * 100) + "% (α = " + r.alfa.toFixed(2) + ")</span><div class='barra-alfa' style='width:" +
      r.alfa * 100 + "%'></div></li>";
  }).join("");

  // resumen en palabras
  const dondeEsta = c.sinCamino ? "no tiene camino a ningún servicio (proximidad 0)" :
    "está a " + textoDistancia(c.d) + " de un servicio";
  document.getElementById("resumenCalculo").innerHTML =
    "La calle " + c.id + " tiene una severidad de " + c.severidad.toFixed(1) + "/10, un flujo de " + c.flujo +
    (propia ? "/1000" : " vehículos por hora") + " y " + dondeEsta + ". Se cumplen " + activas.length +
    (activas.length === 1 ? " regla" : " reglas") + " y el resultado es <b>Q = " + c.Q.toFixed(1) + "</b> " +
    etiquetaNivel(c.nivel) + ".";

  pintarTablaReglas(c);

  // 4. resultado
  graficarSalida("graficaSalida", c.inferencia, c.Q);
}

// Las 15 reglas acomodadas en 3 tablas (una por nivel de severidad)
function pintarTablaReglas(c) {
  const nivelesS = ["baja", "media", "alta"];
  const nivelesF = ["bajo", "medio", "alto"];
  const nivelesP = ["baja", "media", "alta"];
  let html = "";
  for (const s of nivelesS) {
    html += "<div class='col-md-4'><table class='table table-bordered table-sm small text-center mb-0'>" +
      "<caption class='caption-top'>Severidad <b>" + s + "</b></caption>" +
      "<thead><tr><th>Flujo \\ Prox.</th>" + nivelesP.map(function (p) { return "<th>" + p + "</th>"; }).join("") +
      "</tr></thead><tbody>";
    for (const f of nivelesF) {
      html += "<tr><th>" + f + "</th>";
      for (const p of nivelesP) {
        const i = reglasQueCubren(s, f, p)[0];
        const activa = c.inferencia.activaciones[i] > 0;
        html += "<td class='" + (activa ? "table-warning fw-bold" : "") + "'>R" + (i + 1) + "<br>" +
          NIVELES[REGLAS[i][1]].texto + "</td>";
      }
      html += "</tr>";
    }
    html += "</tbody></table></div>";
  }
  document.getElementById("tablaReglas").innerHTML = html;
}

// =====================================================
// Pestaña: Dijkstra paso a paso
// =====================================================
function textoModo() {
  if (modoDijkstra === "real") {
    return "Así trabaja Dijkstra de verdad: guarda los cruces pendientes en una <b>cola de prioridad</b> " +
      "(un montículo binario) y en cada paso saca el de <b>menor distancia</b>, que ya queda definitivo. " +
      "Después revisa sus vecinos por si encuentra un camino más corto. Los servicios empiezan en la cola con " +
      "distancia 0 (es como un supernodo unido a todos ellos con peso 0).";
  }
  if (estado.unidad === "cuadra") {
    return "Dijkstra calcula <b>a cuántas cuadras</b> está cada cruce del servicio más cercano. " +
      "En esta vista se agrupan los cruces por distancia: en cada paso se avanza <b>una cuadra</b> desde H, E y C.";
  }
  return "Dijkstra calcula <b>a cuántos metros</b> está cada cruce del servicio más cercano, sumando la longitud " +
    "de las calles. En esta vista se agrupan los cruces por <b>rangos de distancia</b>: en cada paso se avanzan " +
    "<b>" + anchoRango + " m</b> más.";
}

// Límites de cada paso de "por distancias": 0, Δ, 2Δ, ... hasta la distancia más grande
function limitesOndas() {
  const finitas = estado.dijkstra.dist.filter(function (d) { return d < Infinity; });
  const maximo = Math.max(...finitas);
  const ancho = estado.unidad === "cuadra" ? 1 : anchoRango;
  const limites = [0];
  while (limites[limites.length - 1] < maximo) limites.push(limites.length * ancho);
  return limites;
}

// Foto para la vista "por distancias": se muestran los cruces hasta la distancia limite
function fotoOndas(limite) {
  const d = estado.dijkstra;
  const foto = { dist: [], predecesor: [], visitado: [] };
  for (let n = 0; n < estado.grafo.numNodos; n++) {
    const alcanzado = d.dist[n] <= limite;
    foto.dist.push(alcanzado ? d.dist[n] : Infinity);
    foto.predecesor.push(alcanzado ? d.predecesor[n] : -1);
    foto.visitado.push(alcanzado);
  }
  return foto;
}

// Foto antes de sacar el primer cruce: sólo las fuentes, en la cola
function fotoInicial() {
  const n = estado.grafo.numNodos;
  const foto = {
    dist: new Array(n).fill(Infinity),
    predecesor: new Array(n).fill(-1),
    visitado: new Array(n).fill(false),
    cola: []
  };
  for (const s of estado.servicios) {
    foto.dist[s.nodo] = 0;
    foto.cola.push([0, s.nodo]);
  }
  return foto;
}

function totalPasosDijkstra() {
  if (modoDijkstra === "real") return estado.dijkstra.pasos.length + 2; // inicio + una extracción por cruce + final
  return limitesOndas().length + 1;                                     // un paso por rango + final
}

// Contenido de la cola como texto: cruce (distancia), de menor a mayor
function textoCola(foto) {
  const entradas = foto.cola.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
  if (entradas.length === 0) return "vacía";
  const MAX = 20;
  let html = entradas.slice(0, MAX).map(function (e) {
    const vieja = foto.visitado[e[1]]; // si el cruce ya salió, esta entrada se descartará
    return "<span class='entrada-cola" + (vieja ? " vieja" : "") + "'>cruce " + nombreNodo(e[1]) + " (" +
      distanciaCorta(e[0]) + ")</span>";
  }).join(" ");
  if (entradas.length > MAX) html += " … y " + (entradas.length - MAX) + " más";
  return html;
}

function textoFinalDijkstra() {
  const c = buscarCalle(calleSeleccionada);
  return "<b>¿Para qué sirve?</b> Cada calle dañada toma la distancia más chica de sus dos cruces. " +
    "En general, entre más cerca, más prioridad.<br>Ejemplo: la calle " + c.id + " une los cruces " + nombreNodo(c.u) + " y " +
    nombreNodo(c.v) + ", así que " + (c.sinCamino ? "no tiene camino a ningún servicio." : "está a " + textoDistancia(c.d) + ".");
}

function pintarDijkstra() {
  const cv = document.getElementById("mapaDijkstra");
  const total = totalPasosDijkstra();
  if (pasoDijkstra > total - 1) pasoDijkstra = total - 1; // por si cambió el ancho de los rangos
  const k = pasoDijkstra;
  const n = estado.grafo.numNodos;

  document.getElementById("textoModoDijkstra").innerHTML = textoModo();
  document.getElementById("leyendaCola").style.display = modoDijkstra === "real" ? "" : "none";
  document.getElementById("leyendaProvisional").style.display = modoDijkstra === "real" ? "" : "none";

  let html = "<b>Iteración " + (k + 1) + " de " + total + "</b><br>";

  if (modoDijkstra === "ondas") {
    const limites = limitesOndas();
    const fuentes = estado.servicios.map(function (s) { return s.nodo; });
    if (k === 0) {
      dibujarDijkstra(cv, estado, fotoOndas(0), fuentes);
      html += "Empezamos en los servicios: " + textoServicios(estado) + ". Están a <b>" + textoDistancia(0) + "</b>.";
    } else if (k < limites.length) {
      const desde = limites[k - 1], hasta = limites[k];
      const nodos = [];
      for (let i = 0; i < n; i++) {
        if (estado.dijkstra.dist[i] > desde && estado.dijkstra.dist[i] <= hasta) nodos.push(i);
      }
      dibujarDijkstra(cv, estado, fotoOndas(hasta), nodos);
      const nombres = listaCorta(nodos.map(nombreNodo), 15);
      if (estado.unidad === "cuadra") {
        html += "Avanzamos una cuadra más. Los cruces " + nombres + " quedan a <b>" + textoCuadras(k) + "</b>.";
      } else if (nodos.length === 0) {
        html += "Avanzamos hasta <b>" + hasta + " m</b>. Ningún cruce queda en este rango.";
      } else {
        html += "Avanzamos hasta <b>" + hasta + " m</b>. Los cruces " + nombres + " quedan a más de " + desde +
          " m y hasta " + hasta + " m (su distancia exacta está en el mapa).";
      }
      if (k === limites.length - 1) html += "<br>Ya todos los cruces que se pueden alcanzar tienen distancia.";
    } else {
      dibujarDijkstra(cv, estado, fotoOndas(Infinity), []);
      html += textoFinalDijkstra();
    }
  } else {
    const pasos = estado.dijkstra.pasos;
    if (k === 0) {
      const foto = fotoInicial();
      dibujarDijkstra(cv, estado, foto, []);
      html += "Se meten los servicios a la cola con distancia 0. Todavía no se saca ningún cruce." +
        "<div class='small mt-2'><b>Cola:</b> " + textoCola(foto) + "</div>";
    } else if (k <= pasos.length) {
      const p = pasos[k - 1];
      dibujarDijkstra(cv, estado, p, [p.nodo]);
      html += "Se saca de la cola el cruce <b>" + nombreNodo(p.nodo) + "</b>, el de menor distancia (<b>" +
        textoDistancia(p.distancia) + "</b>). Su distancia ya es definitiva.<br>";
      if (p.actualizados.length > 0) {
        html += "Se revisan sus vecinos y mejoran: " + listaCorta(p.actualizados.map(function (v) {
          return "cruce " + nombreNodo(v) + " → " + textoDistancia(p.dist[v]);
        }), 10) + ".";
      } else {
        html += "Ningún vecino mejora (ya tenían un camino igual o más corto).";
      }
      html += "<div class='small mt-2'><b>Cola:</b> " + textoCola(p) + "</div>";
    } else {
      dibujarDijkstra(cv, estado, pasos[pasos.length - 1], []);
      html += "La cola quedó vacía: los " + pasos.length + " cruces alcanzables ya tienen su distancia definitiva.<br>" +
        textoFinalDijkstra();
    }
  }

  // cruces a los que no se puede llegar (red con varias componentes)
  const sinLlegar = estado.dijkstra.dist.filter(function (d) { return d === Infinity; }).length;
  if (sinLlegar > 0 && k === total - 1) {
    html += "<br><b>Atención:</b> " + sinLlegar + " cruces no se pueden alcanzar desde ningún servicio (están en otra componente).";
  }

  const explicacion = document.getElementById("explicacionDijkstra");
  explicacion.innerHTML = html;
  cv.setAttribute("aria-label", "Mapa de Dijkstra. " + explicacion.textContent);

  document.getElementById("btnAnterior").disabled = k === 0;
  document.getElementById("btnSiguiente").disabled = k === total - 1;

  pintarDatosGrafo();
}

// Recuadro con los datos del grafo y la complejidad
function pintarDatosGrafo() {
  const g = infoGrafo();
  const d = estado.dijkstra;
  const cuadricula = estado.tipo === "cuadricula";
  const nombreGrado = { 2: "esquinas", 3: "orillas", 4: "interior" };
  const grados = Object.keys(g.cuantosPorGrado).map(function (gr) {
    return g.cuantosPorGrado[gr] + " de grado " + gr + (cuadricula ? " (" + nombreGrado[gr] + ")" : "");
  }).join(", ");
  const raices = estado.servicios.length;
  const alcanzados = d.dist.filter(function (x) { return x < Infinity; }).length;
  const ramas = d.predecesor.filter(function (p) { return p !== -1; }).length;

  let html = "<details><summary><b>Para los curiosos: datos del grafo G = (V, E, w)</b></summary><ul class='mb-0 mt-1 ps-3'>";
  html += "<li>|V| = " + g.nodos + " cruces y |E| = " + g.aristas + " calles, " +
    (cuadricula ? "todas con peso w = 1." : "con peso w = longitud (de " + g.pesoMin + " a " + g.pesoMax + " m).") + "</li>";
  html += "<li>Cruces: " + grados + ". Suma de grados = " + g.sumaGrados + " = 2|E| (lema del apretón de manos).</li>";
  html += "<li>" + (g.componentes === 1 ? "Es <b>conexo</b> (una sola componente)." :
    "Tiene <b>" + g.componentes + " componentes conexas</b>: hay cruces sin camino a los servicios.") + "</li>";
  if (cuadricula) {
    html += "<li>Diámetro = " + g.diametro + " cuadras. Con pesos 1, la distancia entre dos cruces es " +
      "|Δfila| + |Δcolumna| (distancia Manhattan), y Dijkstra da lo mismo que BFS.</li>";
  } else {
    html += "<li>" + (g.diametro !== null ? "Diámetro = " + g.diametro + " calles (contando calles, sin pesos). " : "") +
      "Como las calles miden distinto, el camino con menos calles no siempre es el más corto en metros: " +
      "por eso se usa Dijkstra y no BFS.</li>";
  }
  html += "<li>Complejidad con montículo binario: O((V + E) log V). En este escenario hubo " + d.inserciones +
    " inserciones y " + d.inserciones + " extracciones; " + (d.inserciones - alcanzados) + " entradas viejas se descartaron.</li>";
  html += "<li>Las líneas azules forman un <b>bosque</b> de " + raices + " árboles de caminos mínimos (uno por servicio): " +
    alcanzados + " cruces alcanzados − " + raices + " raíces = " + ramas + " aristas, sin ciclos.</li></ul></details>";
  document.getElementById("datosGrafo").innerHTML = html;
}

// =====================================================
// Pestaña: Gráficas
// =====================================================
function pintarGraficas() {
  const nombre = escenarioActual === "M" ? "mis datos" : "escenario " + escenarioActual;
  const recorte = estado.calles.length > MAX_BARRAS ? ", las " + MAX_BARRAS + " más urgentes" : "";
  document.getElementById("tituloQ").textContent = "Prioridad de cada calle (" + nombre + recorte + ")";
  graficarQ(estado);
  graficarLugares(estado);
  graficarFunciones(document.getElementById("selVariable").value);

  // texto alternativo con los datos de la gráfica de lugares (para lector de pantalla)
  const cambios = estado.ranking.slice(0, MAX_BARRAS).filter(function (c) { return c.lugarBase !== c.lugar; })
    .map(function (c) {
      const n = c.lugarBase - c.lugar;
      return "calle " + c.id + (n > 0 ? " sube " : " baja ") + Math.abs(n);
    });
  document.getElementById("graficaRanking").setAttribute("aria-label",
    "Lugares que sube o baja cada calle con el modelo, comparado con usar sólo la severidad: " +
    (cambios.length ? cambios.join(", ") : "ninguna cambia") + ".");

  // la comparación B y C contra A sólo tiene sentido en la cuadrícula
  const esCuadricula = estado.tipo === "cuadricula";
  document.getElementById("graficaEscenariosCaja").style.display = esCuadricula ? "" : "none";
  document.getElementById("notaEscenarios").style.display = esCuadricula ? "none" : "";
  if (esCuadricula) {
    graficarEscenarios(ESC.A, ESC.B, ESC.C);
    const partes = [];
    for (const clave of ["B", "C"]) {
      for (const c of ESC[clave].calles) {
        const dif = c.Q - calleDe(ESC.A, c.id).Q;
        if (Math.abs(dif) > 0.01) partes.push(clave + ", calle " + c.id + ": " + (dif > 0 ? "+" : "−") + Math.abs(dif).toFixed(1));
      }
    }
    document.getElementById("graficaEscenarios").setAttribute("aria-label",
      "Cambio de prioridad respecto al escenario A: " + partes.join("; ") + ".");
  }

  const inv = contarInversiones(estado.calles);
  document.getElementById("textoInversiones").innerHTML =
    "Si comparas las calles de dos en dos, en <b>" + inv.inversiones + "</b> de " + inv.pares +
    " parejas el modelo las ordena al revés que la severidad sola." +
    "<details class='mt-1'><summary>Para los curiosos</summary>" +
    "Hay C(" + estado.calles.length + ", 2) = " + inv.pares + " pares de calles; los que cambian de orden se llaman " +
    "inversiones. τ de Kendall = " + inv.tau.toFixed(2) + " (1 = mismo orden, 0 = sin relación, −1 = orden al revés). " +
    "Si dos calles tienen la misma severidad, en el orden por severidad se desempata por número de calle.</details>";
}

// =====================================================
// Pruebas automáticas (se muestran al final de la página)
// =====================================================
function mostrarPruebas(resultados) {
  const correctas = resultados.filter(function (r) { return r.ok; }).length;
  document.getElementById("resumenPruebas").innerHTML =
    "Pruebas automáticas del programa: <b>" + correctas + " de " + resultados.length + "</b> correctas " +
    (correctas === resultados.length ? "(todas pasan)" : "(hay fallas)");
  document.getElementById("listaPruebas").innerHTML = resultados.map(function (r) {
    return "<li class='" + (r.ok ? "text-success" : "text-danger") + "'>" + (r.ok ? "✔&#xFE0E; " : "✘&#xFE0E; FALLA: ") + r.nombre + "</li>";
  }).join("");
}

// =====================================================
// Eventos
// =====================================================
document.querySelectorAll(".escenario-card").forEach(function (t) {
  t.addEventListener("click", function () { seleccionarEscenario(t.dataset.escenario); });
  // con teclado: Enter o espacio
  t.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      seleccionarEscenario(t.dataset.escenario);
    }
  });
});

document.getElementById("btnComenzar").addEventListener("click", irAEscenarios);
document.querySelectorAll("#pasosWizard .paso-wizard").forEach(function (b) {
  b.addEventListener("click", function () { irAPaso(parseInt(b.dataset.paso)); });
});

document.getElementById("btnContinuar").addEventListener("click", irAExplorar);
document.getElementById("btnCambiar").addEventListener("click", function () {
  if (escenarioActual === "M") irADatos();
  else volverAEscenarios();
});
document.getElementById("tarjetaCaso").addEventListener("click", irACaso);
document.getElementById("btnVolverCaso").addEventListener("click", volverAEscenarios);
document.getElementById("tarjetaDatos").addEventListener("click", irADatos);
document.getElementById("btnVolverDatos").addEventListener("click", volverAEscenarios);

document.querySelectorAll("#pestanas .nav-link").forEach(function (a) {
  a.addEventListener("click", function (e) {
    e.preventDefault();
    mostrarPestana(a.dataset.pestana);
  });
  // flechas izquierda / derecha para cambiar de pestaña con el teclado
  a.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const todas = [...document.querySelectorAll("#pestanas .nav-link")];
    const i = todas.indexOf(a) + (e.key === "ArrowRight" ? 1 : -1);
    const siguiente = todas[(i + todas.length) % todas.length];
    mostrarPestana(siguiente.dataset.pestana);
    siguiente.focus();
  });
});

document.getElementById("mapa").addEventListener("click", function (e) {
  const id = calleEnClic(this, e, estado);
  if (id === null) return;
  seleccionarCalle(id);
  // en celular la ficha queda abajo del mapa: se baja hasta ella
  if (window.innerWidth < 992) {
    document.getElementById("ficha").scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

document.getElementById("tablaOrden").addEventListener("click", function (e) {
  const fila = e.target.closest("tr[data-id]");
  if (!fila) return;
  const id = fila.dataset.id;
  const conBoton = e.target.closest("button") !== null;
  seleccionarCalle(id);
  // la tabla se vuelve a dibujar: se regresa el foco al botón para no perderlo con el teclado
  if (conBoton) document.querySelector("#tablaOrden tr[data-id='" + CSS.escape(id) + "'] button").focus();
});

document.getElementById("ficha").addEventListener("click", function (e) {
  const boton = e.target.closest("[data-ir]");
  if (boton) mostrarPestana(boton.dataset.ir);
});

document.getElementById("selCalle").addEventListener("change", function (e) {
  calleSeleccionada = buscarCalle(e.target.value).id;
  pintarCalculo();
});

document.getElementById("btnSiguiente").addEventListener("click", function () { pasoDijkstra++; pintarDijkstra(); });
document.getElementById("btnAnterior").addEventListener("click", function () { pasoDijkstra--; pintarDijkstra(); });
document.getElementById("btnReiniciar").addEventListener("click", function () { pasoDijkstra = 0; pintarDijkstra(); });

document.querySelectorAll("input[name='modoDijkstra']").forEach(function (r) {
  r.addEventListener("change", function () {
    modoDijkstra = r.value;
    pasoDijkstra = 0;
    pintarDijkstra();
  });
});

document.getElementById("anchoRango").addEventListener("change", function (e) {
  let valor = parseFloat(e.target.value);
  // no más de 200 pasos: si el ancho es muy chico se sube al mínimo
  const finitas = estado.dijkstra.dist.filter(function (d) { return d < Infinity; });
  const minimo = anchoRedondo(Math.max(...finitas) / 200);
  if (!(valor > 0)) valor = anchoRango; // si escribe algo inválido se regresa al valor anterior
  if (valor < minimo) valor = minimo;
  anchoRango = valor;
  e.target.value = valor;
  pasoDijkstra = 0;
  pintarDijkstra();
});

document.getElementById("selVariable").addEventListener("change", function (e) {
  graficarFunciones(e.target.value);
});

// =====================================================
// Inicio
// =====================================================
dibujarMini(document.getElementById("miniA"), ESC.A);
dibujarMini(document.getElementById("miniB"), ESC.B);
dibujarMini(document.getElementById("miniC"), ESC.C);
dibujarLeyendas();
dibujarRedEjemplo(document.getElementById("redEjemplo"), ESC.A);
seleccionarEscenario("A");
marcarPaso(1);
document.getElementById("rangoMin").textContent = "Q = " + centroideEtiqueta("baja").toFixed(1);
document.getElementById("rangoMax").textContent = "Q = " + centroideEtiqueta("critica").toFixed(1);

// Las pruebas se muestran al final de la página y en la consola (F12)
mostrarPruebas(ejecutarPruebas());
