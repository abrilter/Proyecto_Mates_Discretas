// =====================================================
// app.js
// Controla la página: escenario elegido, pestañas y eventos
// =====================================================

// Se calculan los 3 escenarios una sola vez
const ESC = {
  A: evaluarEscenario("A"),
  B: evaluarEscenario("B"),
  C: evaluarEscenario("C")
};

let escenarioActual = "A";
let estado = ESC.A;
let calleSeleccionada = 12;
let pestanaActual = "mapa";
let pasoDijkstra = 0;
let casos = []; // casos que guarda el usuario

function buscarCalle(id) {
  return estado.calles.find(function (c) { return c.id === id; });
}

function etiquetaNivel(nivel) {
  const n = NIVELES[nivel];
  return "<span class='badge bg-" + n.color + (n.color === "warning" || n.color === "info" ? " text-dark" : "") + "'>" + n.texto + "</span>";
}

function textoCuadras(d) {
  return d + (d === 1 ? " cuadra" : " cuadras");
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
    cambia: "Las calles " + CALLES_ESCENARIO_B.join(", ") + " tienen 30 % más tráfico. Lo demás queda igual.",
    pregunta: "Si una calle tiene más tráfico, ¿sube su prioridad?"
  },
  C: {
    nombre: "Escenario C · Hospital movido",
    cambia: "El hospital pasa de la esquina de arriba a la izquierda (nodo 0) a la de arriba a la derecha (nodo 4).",
    pregunta: "Si cambia la ubicación de un servicio, ¿qué calles se vuelven más o menos urgentes?"
  }
};

function top5(esc) {
  return esc.ranking.slice(0, 5).map(function (c) { return c.id; }).join(", ");
}

function mostrarDescEscenario() {
  const info = INFO_ESCENARIOS[escenarioActual];
  let html = "<b>¿Qué cambia?</b> " + info.cambia + "<br>" +
    "<b>¿Qué se evalúa?</b> " + info.pregunta + "<br>";

  if (escenarioActual === "A") {
    html += "<b>Resultado:</b> las 5 calles más urgentes son " + top5(ESC.A) + ".";
  } else {
    html += "<b>Resultado:</b><ul class='mb-1'>";
    for (const c of estado.calles) {
      const antes = ESC.A.calles.find(function (x) { return x.id === c.id; });
      const dif = c.Q - antes.Q;
      if (Math.abs(dif) < 0.01) continue;
      let porque = "";
      if (antes.flujo !== c.flujo) porque = "tráfico " + antes.flujo + " → " + c.flujo;
      if (antes.d !== c.d) porque = "distancia " + antes.d + " → " + textoCuadras(c.d);
      html += "<li>Calle " + c.id + " (" + porque + "): prioridad " + antes.Q.toFixed(1) + " → " + c.Q.toFixed(1) +
        " <b>" + (dif > 0 ? "▲ sube " : "▼ baja ") + Math.abs(dif).toFixed(1) + "</b>, lugar " + antes.lugar + " → " + c.lugar + "</li>";
    }
    html += "</ul>Las 5 más urgentes: antes " + top5(ESC.A) + " · ahora <b>" + top5(estado) + "</b>.";
  }
  document.getElementById("descEscenario").innerHTML = html;
}

// Paso 1: sólo se marca la tarjeta y se muestra una vista previa
function seleccionarEscenario(clave) {
  escenarioActual = clave;
  estado = ESC[clave];
  pasoDijkstra = 0;
  document.querySelectorAll(".escenario-card").forEach(function (t) {
    t.classList.toggle("seleccionado", t.dataset.escenario === clave);
  });
  const info = INFO_ESCENARIOS[clave];
  document.getElementById("previaEscenario").innerHTML =
    "<b>" + info.nombre + "</b><br><b>¿Qué cambia?</b> " + info.cambia + "<br><b>¿Qué se evalúa?</b> " + info.pregunta;
  document.getElementById("btnContinuar").textContent = "Continuar con el escenario " + clave + " →";
}

// Pasar al paso 2
function irAExplorar() {
  document.getElementById("vistaEscenario").style.display = "none";
  document.getElementById("vistaExplorar").style.display = "block";
  document.getElementById("indicador1").classList.remove("actual");
  document.getElementById("indicador2").classList.add("actual");
  document.getElementById("tituloEscenario").textContent = INFO_ESCENARIOS[escenarioActual].nombre;
  mostrarDescEscenario();
  mostrarPestana(pestanaActual); // se dibuja ya visible, así las gráficas toman su tamaño
  window.scrollTo(0, 0);
}

// Ir a "Prueba tu propio caso" (no depende del escenario)
function irACaso() {
  document.getElementById("vistaEscenario").style.display = "none";
  document.getElementById("vistaExplorar").style.display = "none";
  document.getElementById("vistaCaso").style.display = "block";
  document.getElementById("indicador1").classList.remove("actual");
  document.getElementById("indicador2").classList.add("actual");
  document.getElementById("textoPaso2").textContent = "Probar un caso";
  pintarCaso(); // se dibuja ya visible, así la gráfica toma su tamaño
  window.scrollTo(0, 0);
}

// Regresar al paso 1 (desde explorar o desde prueba tu caso)
function volverAEscenarios() {
  document.getElementById("vistaExplorar").style.display = "none";
  document.getElementById("vistaCaso").style.display = "none";
  document.getElementById("vistaEscenario").style.display = "block";
  document.getElementById("textoPaso2").textContent = "Explorar resultados";
  document.getElementById("indicador2").classList.remove("actual");
  document.getElementById("indicador1").classList.add("actual");
  window.scrollTo(0, 0);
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
    a.classList.toggle("active", a.dataset.pestana === nombre);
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
  dibujarMapa(document.getElementById("mapa"), estado, calleSeleccionada);

  // ficha de la calle seleccionada
  const c = buscarCalle(calleSeleccionada);
  document.getElementById("ficha").innerHTML =
    "<div class='d-flex justify-content-between align-items-start'>" +
    "<div><h5 class='mb-1'>Calle " + c.id + "</h5>" +
    "<div class='numero-grande' style='color:" + colorPrioridad(c.Q) + "'>" + c.Q.toFixed(1) + "</div>" +
    "<small class='text-muted'>prioridad de 100</small></div>" +
    "<div class='text-end'>" + etiquetaNivel(c.nivel) + "<br><small>" + NIVELES[c.nivel].accion + "</small><br>" +
    "<b>Lugar " + c.lugar + "</b> de 20</div></div>" +
    "<hr class='my-2'>" +
    "<div class='small'>Daño: <b>" + c.severidad.toFixed(1) + "</b> / 10 · Tráfico: <b>" + c.flujo + "</b> veh/h · " +
    "Distancia a un servicio: <b>" + textoCuadras(c.d) + "</b></div>" +
    "<div class='small mt-1'>Con sólo la severidad estaría en el lugar " + c.lugarBase + ".</div>" +
    "<button class='btn btn-sm btn-outline-primary mt-2' onclick=\"mostrarPestana('calculo')\">Ver cómo se calculó →</button>";

  // tabla con el orden de reparación
  let html = "<thead class='table-light'><tr><th>Lugar</th><th>Calle</th><th>Prioridad</th><th>Nivel</th></tr></thead><tbody>";
  for (const x of estado.ranking) {
    html += "<tr data-id='" + x.id + "' class='" + (x.id === calleSeleccionada ? "fila-sel" : "") + "'>" +
      "<td>" + x.lugar + "</td><td>" + x.id + "</td>" +
      "<td><div class='d-flex align-items-center gap-2'><div class='barra' style='width:" + x.Q * 0.8 + "px;background:" +
      colorPrioridad(x.Q) + "'></div>" + x.Q.toFixed(1) + "</div></td>" +
      "<td>" + etiquetaNivel(x.nivel) + "</td></tr>";
  }
  document.getElementById("tablaOrden").innerHTML = html + "</tbody>";
}

function seleccionarCalle(id) {
  calleSeleccionada = id;
  pintarMapa();
}

// =====================================================
// Pestaña: ¿Cómo se calcula?
// =====================================================
function pintarCalculo() {
  const c = buscarCalle(calleSeleccionada);

  // lista de calles en el selector
  const sel = document.getElementById("selCalle");
  sel.innerHTML = [...estado.calles].sort(function (a, b) { return a.id - b.id; }).map(function (x) {
    return "<option value='" + x.id + "'>Calle " + x.id + " (Q = " + x.Q.toFixed(1) + ")</option>";
  }).join("");
  sel.value = c.id;

  // 1. datos
  document.getElementById("tablaDatos").innerHTML =
    "<tr><td>Daño (severidad)</td><td>" + c.severidad.toFixed(1) + " / 10</td></tr>" +
    "<tr><td>Tráfico (flujo)</td><td>" + c.flujo + " veh/h</td></tr>" +
    "<tr><td>Distancia (Dijkstra)</td><td>" + textoCuadras(c.d) + "</td></tr>" +
    "<tr><td>Proximidad</td><td>" + c.p.toFixed(1) + " / 100</td></tr>";

  // 2. grados de pertenencia (sólo los que no son cero)
  const nombres = { S: "Daño", F: "Tráfico", P: "Cercanía" };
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
      Math.round(r.alfa * 100) + "%</span><div class='barra-alfa' style='width:" + r.alfa * 100 + "%'></div></li>";
  }).join("");

  // 4. resultado
  graficarSalida("graficaSalida", c.inferencia, c.Q);

  // resumen en palabras
  document.getElementById("resumenCalculo").innerHTML =
    "La calle " + c.id + " tiene un daño de " + c.severidad.toFixed(1) + "/10, " + c.flujo +
    " vehículos por hora y está a " + textoCuadras(c.d) + " de un servicio. Se cumplen " + activas.length +
    (activas.length === 1 ? " regla" : " reglas") + " y el resultado es <b>Q = " + c.Q.toFixed(1) + "</b> " +
    etiquetaNivel(c.nivel) + ".";
}

// =====================================================
// Pestaña: Dijkstra paso a paso
// =====================================================
function pintarDijkstra() {
  const maximo = Math.max(...estado.dijkstra.dist);
  const total = maximo + 2; // una ola por distancia + paso final
  const k = pasoDijkstra;
  const s = estado.servicios;
  const cv = document.getElementById("mapaDijkstra");

  if (k <= maximo) dibujarDijkstra(cv, estado, k, true);
  else dibujarDijkstra(cv, estado, maximo, false);

  let html = "<b>Paso " + (k + 1) + " de " + total + "</b><br>";
  if (k === 0) {
    html += "Empezamos en los servicios: H (cruce " + s.H + "), E (cruce " + s.E + ") y C (cruce " + s.C + "). " +
      "Están a <b>0 cuadras</b>.";
  } else if (k <= maximo) {
    const nodos = [];
    for (let n = 0; n < NUM_NODOS; n++) if (estado.dijkstra.dist[n] === k) nodos.push(n);
    html += "Avanzamos una cuadra más. Los cruces " + nodos.join(", ") + " quedan a <b>" + textoCuadras(k) + "</b>.";
    if (k === maximo) html += "<br>Ya todos los cruces tienen distancia.";
  } else {
    const c = buscarCalle(calleSeleccionada);
    html += "<b>¿Para qué sirve?</b> Cada calle dañada toma la distancia más chica de sus dos cruces. " +
      "Entre más cerca, más prioridad.<br>Ejemplo: la calle " + c.id + " une los cruces " + c.u + " y " + c.v +
      ", así que está a " + textoCuadras(c.d) + ".";
  }
  document.getElementById("explicacionDijkstra").innerHTML = html;

  document.getElementById("btnAnterior").disabled = k === 0;
  document.getElementById("btnSiguiente").disabled = k === total - 1;
}

// =====================================================
// Prueba tu caso
// Siempre se compara contra las 20 calles del escenario A (base)
// =====================================================
const EJEMPLOS = [
  { nombre: "Bache grave junto al hospital", s: 9, f: 800, d: 0 },
  { nombre: "Daño grave en calle sin tráfico", s: 9, f: 80, d: 6 },
  { nombre: "Daño medio en avenida", s: 5, f: 900, d: 2 },
  { nombre: "Grieta leve en calle tranquila", s: 2, f: 100, d: 5 }
];

function leerCaso() {
  return evaluarCaso(
    parseFloat(document.getElementById("casoS").value),
    parseInt(document.getElementById("casoF").value),
    parseInt(document.getElementById("casoD").value),
    ESC.A
  );
}

function pintarCaso() {
  const r = leerCaso();
  document.getElementById("txtS").textContent = r.s.toFixed(1);
  document.getElementById("txtF").textContent = r.f + " veh/h";
  document.getElementById("txtD").textContent = textoCuadras(r.d);

  // ¿qué hace el modelo comparado con usar sólo la severidad?
  let veredicto;
  const motivo = r.razones.length ? " porque " + r.razones.join(", ") : "";
  if (r.lugar < r.lugarSev) {
    veredicto = "<div class='alert alert-success py-2 mb-0'>▲ El modelo la <b>sube " + (r.lugarSev - r.lugar) +
      " lugares</b> respecto a usar sólo la severidad" + motivo + ".</div>";
  } else if (r.lugar > r.lugarSev) {
    veredicto = "<div class='alert alert-warning py-2 mb-0'>▼ El modelo la <b>baja " + (r.lugar - r.lugarSev) +
      " lugares</b> respecto a usar sólo la severidad" + motivo + ".</div>";
  } else {
    veredicto = "<div class='alert alert-secondary py-2 mb-0'>Queda en el mismo lugar que si sólo se usara la severidad" + motivo + ".</div>";
  }

  document.getElementById("resultadoCaso").innerHTML =
    "<div class='d-flex justify-content-between align-items-start'>" +
    "<div><div class='small text-muted'>Prioridad</div>" +
    "<div class='numero-grande' style='color:" + colorPrioridad(r.Q) + "'>" + r.Q.toFixed(1) + "</div></div>" +
    "<div class='text-end'>" + etiquetaNivel(r.nivel) + "<br><b>" + NIVELES[r.nivel].accion + "</b></div></div>" +
    "<p class='mt-2 mb-2'>Entre las 20 calles del escenario base quedaría en el <b>lugar " + r.lugar +
    "</b>. Si sólo se usara la severidad quedaría en el lugar " + r.lugarSev + ".</p>" + veredicto;

  graficarSalida("graficaCaso", r.inferencia, r.Q);
  pintarTablaCasos();
}

function pintarTablaCasos() {
  if (casos.length === 0) {
    document.getElementById("tablaCasos").innerHTML =
      "<tr><td class='text-muted'>Todavía no guardas casos. Mueve los controles y presiona “Guardar este caso”.</td></tr>";
    return;
  }
  let html = "<thead class='table-dark'><tr><th>#</th><th>Daño</th><th>Tráfico</th><th>Distancia</th>" +
    "<th>Prioridad</th><th>Nivel</th><th>Lugar (modelo)</th><th>Lugar (sólo severidad)</th><th></th></tr></thead><tbody>";
  casos.forEach(function (c, i) {
    const r = evaluarCaso(c.s, c.f, c.d, ESC.A); // siempre contra el escenario base
    html += "<tr><td>" + (i + 1) + "</td><td>" + r.s.toFixed(1) + "</td><td>" + r.f + "</td><td>" + textoCuadras(r.d) +
      "</td><td><b>" + r.Q.toFixed(1) + "</b></td><td>" + etiquetaNivel(r.nivel) + "</td><td>" + r.lugar +
      "</td><td>" + r.lugarSev + "</td><td><button class='btn btn-sm btn-outline-danger' onclick='borrarCaso(" + i +
      ")'>Borrar</button></td></tr>";
  });
  document.getElementById("tablaCasos").innerHTML = html + "</tbody>";
}

function borrarCaso(i) {
  casos.splice(i, 1);
  pintarTablaCasos();
}

function ponerEjemplo(e) {
  document.getElementById("casoS").value = e.s;
  document.getElementById("casoF").value = e.f;
  document.getElementById("casoD").value = e.d;
  pintarCaso();
}

// =====================================================
// Pestaña: Gráficas
// =====================================================
function pintarGraficas() {
  document.getElementById("tituloQ").textContent = "Prioridad de cada calle (escenario " + escenarioActual + ")";
  graficarQ(estado);
  graficarRanking(estado);
  graficarEscenarios(ESC.A, ESC.B, ESC.C);
  graficarFunciones(document.getElementById("selVariable").value);
}

// =====================================================
// Eventos
// =====================================================
document.querySelectorAll(".escenario-card").forEach(function (t) {
  t.addEventListener("click", function () { seleccionarEscenario(t.dataset.escenario); });
});

document.getElementById("btnContinuar").addEventListener("click", irAExplorar);
document.getElementById("btnCambiar").addEventListener("click", volverAEscenarios);
document.getElementById("tarjetaCaso").addEventListener("click", irACaso);
document.getElementById("btnVolverCaso").addEventListener("click", volverAEscenarios);

document.querySelectorAll("#pestanas .nav-link").forEach(function (a) {
  a.addEventListener("click", function (e) {
    e.preventDefault();
    mostrarPestana(a.dataset.pestana);
  });
});

document.getElementById("mapa").addEventListener("click", function (e) {
  const id = calleEnClic(this, e, estado);
  if (id !== null) seleccionarCalle(id);
});

document.getElementById("tablaOrden").addEventListener("click", function (e) {
  const fila = e.target.closest("tr[data-id]");
  if (fila) seleccionarCalle(parseInt(fila.dataset.id));
});

document.getElementById("selCalle").addEventListener("change", function (e) {
  calleSeleccionada = parseInt(e.target.value);
  pintarCalculo();
});

document.getElementById("btnSiguiente").addEventListener("click", function () { pasoDijkstra++; pintarDijkstra(); });
document.getElementById("btnAnterior").addEventListener("click", function () { pasoDijkstra--; pintarDijkstra(); });
document.getElementById("btnReiniciar").addEventListener("click", function () { pasoDijkstra = 0; pintarDijkstra(); });

["casoS", "casoF", "casoD"].forEach(function (id) {
  document.getElementById(id).addEventListener("input", pintarCaso);
});

document.getElementById("btnAgregar").addEventListener("click", function () {
  const r = leerCaso();
  casos.push({ s: r.s, f: r.f, d: r.d });
  pintarTablaCasos();
});

document.getElementById("ejemplos").innerHTML = EJEMPLOS.map(function (e, i) {
  return "<button class='btn btn-sm btn-outline-secondary' data-ej='" + i + "'>" + e.nombre + "</button>";
}).join("");
document.getElementById("ejemplos").addEventListener("click", function (e) {
  const b = e.target.closest("button[data-ej]");
  if (b) ponerEjemplo(EJEMPLOS[parseInt(b.dataset.ej)]);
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
seleccionarEscenario("A");
document.getElementById("indicador1").classList.add("actual");

// Las pruebas se ejecutan en la consola del navegador (F12)
ejecutarPruebas();
