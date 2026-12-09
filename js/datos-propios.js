// =====================================================
// datos-propios.js
// Vista "Usar mis propios datos": lee los dos CSV con FileReader,
// pide las escalas, valida, muestra una vista previa y, si todo está bien,
// pasa al paso 2 con la red nueva (escenario "M").
// Usa validarDatos (csv.js), redDesdeDatos y evaluarRed (modelo.js) y usarMisDatos (app.js).
// =====================================================

const archivosCargados = { nodos: null, calles: null, nombreNodos: "", nombreCalles: "" };
let datosLeidos = null;     // resultado de validarDatos
let redLista = null;        // red ya evaluada, lista para continuar
let usandoEjemplo = false;  // si lo cargado es el ejemplo (para no mezclarlo con archivos propios)

function valorDe(id) {
  return document.getElementById(id).value;
}

// Lee un archivo elegido en un <input type="file">
function leerArchivo(input, clave) {
  const archivo = input.files[0];
  if (!archivo) return;
  const lector = new FileReader();
  lector.onload = function () {
    // si antes estaba el ejemplo, se quita y D regresa a su valor normal
    if (usandoEjemplo) {
      usandoEjemplo = false;
      archivosCargados.nodos = null;
      archivosCargados.calles = null;
      archivosCargados.nombreNodos = "";
      archivosCargados.nombreCalles = "";
      document.getElementById("distanciaD").value = 2000;
    }
    archivosCargados[clave] = lector.result;
    archivosCargados[clave === "nodos" ? "nombreNodos" : "nombreCalles"] = archivo.name;
    revisarDatos(true);
  };
  lector.onerror = function () {
    mostrarMensajesDatos(["No se pudo leer el archivo " + archivo.name + "."], [], "");
  };
  lector.readAsText(archivo, "UTF-8");
}

// El ejemplo reproduce la red de 5x5 con calles de 100 m.
// D = 800 m (8 cuadras x 100 m) para que dé lo mismo que el escenario A.
function cargarEjemplo() {
  archivosCargados.nodos = EJEMPLO_NODOS_CSV;
  archivosCargados.calles = EJEMPLO_CALLES_CSV;
  archivosCargados.nombreNodos = "ejemplos/nodos.csv";
  archivosCargados.nombreCalles = "ejemplos/calles.csv";
  usandoEjemplo = true;
  document.getElementById("archivoNodos").value = "";
  document.getElementById("archivoCalles").value = "";
  document.getElementById("sevMin").value = 0;
  document.getElementById("sevMax").value = 10;
  document.getElementById("flujoMin").value = 0;
  document.getElementById("flujoMax").value = 1000;
  document.getElementById("flujoUnidad").value = "veh/h";
  document.getElementById("distanciaD").value = 800;
  document.getElementById("lonLat").checked = false;
  revisarDatos(false, "Se cargó el ejemplo. D quedó en 800 m (8 cuadras × 100 m) para que el resultado sea igual al del escenario A.");
}

// Lee las escalas y D de la página y revisa que tengan sentido
function leerOpciones(errores) {
  const op = {
    sevMin: parseFloat(valorDe("sevMin")), sevMax: parseFloat(valorDe("sevMax")),
    flujoMin: parseFloat(valorDe("flujoMin")), flujoMax: parseFloat(valorDe("flujoMax")),
    unidadFlujo: valorDe("flujoUnidad").trim() || "veh/h",
    D: parseFloat(valorDe("distanciaD")),
    lonLat: document.getElementById("lonLat").checked,
    nombre: archivosCargados.nombreCalles
  };
  if (isNaN(op.sevMin) || isNaN(op.sevMax) || op.sevMin >= op.sevMax) {
    errores.push("Escala de severidad: el mínimo debe ser un número menor que el máximo.");
  }
  if (isNaN(op.flujoMin) || isNaN(op.flujoMax) || op.flujoMin >= op.flujoMax) {
    errores.push("Escala de flujo: el mínimo debe ser un número menor que el máximo.");
  }
  if (!(op.D > 0)) errores.push("D debe ser un número de metros mayor que 0.");
  return op;
}

// Si todas las coordenadas caben en longitud/latitud y tienen decimales, seguramente lo son
function pareceLonLat(nodos) {
  if (nodos.length === 0) return false;
  const enRango = nodos.every(function (n) { return Math.abs(n.x) <= 180 && Math.abs(n.y) <= 90; });
  const conDecimales = nodos.some(function (n) { return !Number.isInteger(n.x) || !Number.isInteger(n.y); });
  return enRango && conDecimales;
}

// Valida todo y actualiza mensajes y vista previa.
// archivosNuevos = true cuando se acaba de elegir un archivo (para adivinar si son lon/lat)
function revisarDatos(archivosNuevos, notaExtra) {
  redLista = null;
  document.getElementById("btnUsarDatos").disabled = true;
  document.getElementById("estadoArchivos").innerHTML =
    "nodos: <b>" + (archivosCargados.nombreNodos || "falta") + "</b> · calles: <b>" + (archivosCargados.nombreCalles || "falta") + "</b>";

  if (archivosCargados.nodos === null || archivosCargados.calles === null) {
    mostrarMensajesDatos([], [], "");
    document.getElementById("tablaPrevia").innerHTML = "";
    return;
  }

  datosLeidos = validarDatos(archivosCargados.nodos, archivosCargados.calles);
  if (archivosNuevos) document.getElementById("lonLat").checked = pareceLonLat(datosLeidos.nodos);

  const errores = datosLeidos.errores.slice();
  const avisos = datosLeidos.avisos.slice();
  const opciones = leerOpciones(errores);
  if (errores.length > 0) {
    mostrarMensajesDatos(errores, avisos, "");
    document.getElementById("tablaPrevia").innerHTML = "";
    return;
  }

  const red = redDesdeDatos(datosLeidos, opciones);
  const resultado = evaluarRed(red);

  // avisos que salen después de evaluar
  if (red.fueraDeEscala.length > 0) {
    avisos.push("Las calles " + listaCorta(red.fueraDeEscala.map(String), 15) + " tienen severidad o flujo fuera de la escala " +
      "indicada; se recortaron a 0–10 y 0–1000. Revisa el mínimo y el máximo.");
  }
  const componentes = datosGrafo(red.grafo).componentes;
  const sinCamino = resultado.calles.filter(function (c) { return c.sinCamino; });
  if (componentes > 1) {
    avisos.push("La red no es conexa: tiene " + componentes + " partes separadas." +
      (sinCamino.length > 0 ? (sinCamino.length === 1 ? " La calle dañada " : " Las calles dañadas ") +
        listaCorta(sinCamino.map(function (c) { return String(c.id); }), 15) +
        (sinCamino.length === 1 ? " no tiene" : " no tienen") + " camino a ningún servicio y se evaluará" +
        (sinCamino.length === 1 ? "" : "n") + " con proximidad 0." :
        " Todas las calles dañadas sí llegan a algún servicio."));
  }

  const cuantos = { H: 0, E: 0, C: 0 };
  red.servicios.forEach(function (s) { cuantos[s.tipo]++; });
  const ok = "Todo bien: " + red.grafo.numNodos + " cruces, " + red.todasLasCalles + " calles (" + red.calles.length +
    " dañadas). Servicios: " + cuantos.H + " hospital(es), " + cuantos.E + " escuela(s), " + cuantos.C + " centro(s)." +
    (notaExtra ? " " + notaExtra : "");
  mostrarMensajesDatos([], avisos, ok);
  pintarVistaPrevia(red);

  redLista = resultado;
  document.getElementById("btnUsarDatos").disabled = false;
}

function mostrarMensajesDatos(errores, avisos, ok) {
  let html = "";
  if (errores.length > 0) {
    html += "<div class='alert alert-danger py-2'><b>Hay que corregir esto antes de continuar:</b><ul class='mb-0'>" +
      errores.map(function (m) { return "<li>" + escaparHTML(m) + "</li>"; }).join("") + "</ul></div>";
  }
  if (avisos.length > 0) {
    html += "<div class='alert alert-warning py-2'><b>Avisos</b> (se puede continuar):<ul class='mb-0'>" +
      avisos.map(function (m) { return "<li>" + escaparHTML(m) + "</li>"; }).join("") + "</ul></div>";
  }
  if (ok) html += "<div class='alert alert-success py-2 mb-0'>" + escaparHTML(ok) + "</div>";
  document.getElementById("mensajesDatos").innerHTML = html;
}

// Los mensajes llevan texto de los archivos: se escapan para que no se interprete como HTML
function escaparHTML(texto) {
  return String(texto).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Tabla con las primeras calles dañadas: valores originales y convertidos
function pintarVistaPrevia(red) {
  const MAX = 15;
  const u = red.escalas.unidadFlujo;
  let html = "<thead class='table-light'><tr><th>Calle</th><th>Cruces</th><th>Longitud</th>" +
    "<th>Severidad original → 0–10</th><th>Flujo original (" + escaparHTML(u) + ") → 0–1000</th><th>Costo</th></tr></thead><tbody>";
  for (const c of red.calles.slice(0, MAX)) {
    html += "<tr><td>" + escaparHTML(c.id) + "</td><td>" + escaparHTML(c.uId) + " – " + escaparHTML(c.vId) + "</td><td>" +
      c.longitud + " m</td><td>" + c.severidadOriginal + " → <b>" + c.severidad + "</b></td><td>" +
      c.flujoOriginal + " → <b>" + c.flujo + "</b></td><td>" + (c.costo === null ? "—" : c.costo) + "</td></tr>";
  }
  if (red.calles.length > MAX) {
    html += "<tr><td colspan='6' class='text-muted'>… y " + (red.calles.length - MAX) + " calles dañadas más.</td></tr>";
  }
  document.getElementById("tablaPrevia").innerHTML = html + "</tbody>";
}

// Pone en las escalas el mínimo y el máximo que hay en los datos
function usarMinMax() {
  if (!datosLeidos) return;
  const danadas = datosLeidos.calles.filter(function (c) { return c.danada; });
  if (danadas.length === 0) return;
  const sev = danadas.map(function (c) { return c.severidad; });
  const flu = danadas.map(function (c) { return c.flujo; });
  document.getElementById("sevMin").value = Math.min(...sev);
  document.getElementById("sevMax").value = Math.max(...sev);
  document.getElementById("flujoMin").value = Math.min(...flu);
  document.getElementById("flujoMax").value = Math.max(...flu);
  revisarDatos(false);
}

// ---------- Eventos ----------
document.getElementById("archivoNodos").addEventListener("change", function () { leerArchivo(this, "nodos"); });
document.getElementById("archivoCalles").addEventListener("change", function () { leerArchivo(this, "calles"); });
document.getElementById("btnEjemplo").addEventListener("click", cargarEjemplo);
document.getElementById("btnMinMax").addEventListener("click", usarMinMax);
["sevMin", "sevMax", "flujoMin", "flujoMax", "flujoUnidad", "distanciaD", "lonLat"].forEach(function (id) {
  document.getElementById(id).addEventListener("change", function () { revisarDatos(false); });
});
document.getElementById("btnUsarDatos").addEventListener("click", function () {
  if (redLista) usarMisDatos(redLista);
});

revisarDatos(false);
