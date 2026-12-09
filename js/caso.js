// =====================================================
// caso.js
// Vista "Prueba tu propio caso".
// Siempre se compara contra las 20 calles del escenario A (base).
// Usa ESC, textoCuadras, etiquetaNivel y barraPrioridad de app.js.
// =====================================================

let casos = []; // casos que guarda el usuario

const EJEMPLOS = [
  { nombre: "Bache grave junto a un servicio", s: 9, f: 800, d: 0 },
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

// " porque tiene mucho tráfico y está cerca de un servicio"
function textoMotivo(lista) {
  if (lista.length === 0) return " por la combinación de flujo y proximidad";
  return " porque " + lista.join(" y ");
}

// "1 lugar", "3 lugares"
function textoLugares(n) {
  return n + (n === 1 ? " lugar" : " lugares");
}

function pintarCaso() {
  const r = leerCaso();
  document.getElementById("txtS").textContent = r.s.toFixed(1);
  document.getElementById("txtF").textContent = r.f + " veh/h";
  document.getElementById("txtD").textContent = textoCuadras(r.d) + " (proximidad " + r.p.toFixed(1) + ")";

  // ¿qué hace el modelo comparado con usar sólo la severidad?
  let veredicto;
  if (r.lugar < r.lugarSev) {
    veredicto = "<div class='alert alert-success py-2 mb-0'>▲ El modelo la <b>sube " + textoLugares(r.lugarSev - r.lugar) +
      "</b> respecto a usar sólo la severidad (con la que estaría en el lugar " + r.lugarSev + ")" + textoMotivo(r.suben) + ".</div>";
  } else if (r.lugar > r.lugarSev) {
    veredicto = "<div class='alert alert-warning py-2 mb-0'>▼ El modelo la <b>baja " + textoLugares(r.lugar - r.lugarSev) +
      "</b> respecto a usar sólo la severidad (con la que estaría en el lugar " + r.lugarSev + ")" + textoMotivo(r.bajan) + ".</div>";
  } else {
    veredicto = "<div class='alert alert-secondary py-2 mb-0'>Queda en el mismo lugar que si sólo se usara la severidad.</div>";
  }

  document.getElementById("resultadoCaso").innerHTML =
    "<div class='d-flex justify-content-between align-items-start'>" +
    "<div><div class='small text-muted'>Prioridad (escala de 0 a 100)</div>" +
    "<div class='numero-grande'>" + r.Q.toFixed(1) + "</div>" + barraPrioridad(r.Q) + "</div>" +
    "<div class='text-end'>" + etiquetaNivel(r.nivel) + "<br><b>" + NIVELES[r.nivel].accion + "</b></div></div>" +
    "<p class='mt-2 mb-2'>Entre las 20 calles del escenario base quedaría en el <b>lugar " + r.lugar +
    "</b>.</p>" + veredicto;

  graficarSalida("graficaCaso", r.inferencia, r.Q);
  pintarTablaCasos();
}

function pintarTablaCasos() {
  if (casos.length === 0) {
    document.getElementById("tablaCasos").innerHTML =
      "<tr><td class='text-muted'>Todavía no guardas casos. Mueve los controles y presiona “Guardar este caso”.</td></tr>";
    return;
  }
  let html = "<thead class='table-dark'><tr><th>#</th><th>Severidad</th><th>Flujo</th><th>Distancia</th>" +
    "<th>Prioridad</th><th>Nivel</th><th>Lugar (modelo)</th><th>Lugar (sólo severidad)</th><th></th></tr></thead><tbody>";
  casos.forEach(function (c, i) {
    const r = evaluarCaso(c.s, c.f, c.d, ESC.A); // siempre contra el escenario base
    html += "<tr><td>" + (i + 1) + "</td><td>" + r.s.toFixed(1) + "</td><td>" + r.f + "</td><td>" + textoCuadras(r.d) +
      "</td><td><b>" + r.Q.toFixed(1) + "</b></td><td>" + etiquetaNivel(r.nivel) + "</td><td>" + r.lugar +
      "</td><td>" + r.lugarSev + "</td><td><button type='button' class='btn btn-sm btn-outline-danger' data-borrar='" + i +
      "' aria-label='Borrar caso " + (i + 1) + "'>Borrar</button></td></tr>";
  });
  document.getElementById("tablaCasos").innerHTML = html + "</tbody>";
}

function ponerEjemplo(e) {
  document.getElementById("casoS").value = e.s;
  document.getElementById("casoF").value = e.f;
  document.getElementById("casoD").value = e.d;
  pintarCaso();
}

// ---------- Eventos ----------
["casoS", "casoF", "casoD"].forEach(function (id) {
  document.getElementById(id).addEventListener("input", pintarCaso);
});

document.getElementById("btnAgregar").addEventListener("click", function () {
  const r = leerCaso();
  casos.push({ s: r.s, f: r.f, d: r.d });
  pintarTablaCasos();
});

document.getElementById("tablaCasos").addEventListener("click", function (e) {
  const boton = e.target.closest("button[data-borrar]");
  if (!boton) return;
  casos.splice(parseInt(boton.dataset.borrar), 1);
  pintarTablaCasos();
});

document.getElementById("ejemplos").innerHTML = EJEMPLOS.map(function (e, i) {
  return "<button type='button' class='btn btn-sm btn-outline-secondary' data-ej='" + i + "'>" + e.nombre + "</button>";
}).join("");
document.getElementById("ejemplos").addEventListener("click", function (e) {
  const b = e.target.closest("button[data-ej]");
  if (b) ponerEjemplo(EJEMPLOS[parseInt(b.dataset.ej)]);
});
