// =====================================================
// modelo.js
// Junta el grafo y el sistema difuso:
//   distancia (Dijkstra) -> proximidad -> inferencia -> Q
//
// Todo se calcula sobre una "red":
//   { tipo, nombre, grafo, calles, servicios: [{ tipo: "H"|"E"|"C", nodo }], D, unidad }
// A, B y C son redes de la cuadrícula (unidad "cuadra", D = 8);
// los datos propios son una red armada desde los CSV (unidad "m", D en metros).
// =====================================================

const NOMBRE_SERVICIO = { H: "hospital", E: "escuela", C: "centro" };

// Ordena ids de calles: números de menor a mayor, textos en orden alfabético ("C2" antes que "C10")
function compararIds(a, b) {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "es", { numeric: true });
}

// Evalúa una red completa
function evaluarRed(red) {
  const fuentes = red.servicios.map(function (s) { return s.nodo; });
  const resultado = dijkstra(red.grafo, fuentes);

  const calles = red.calles.map(function (c) {
    const calle = { ...c };
    // una calle está tan cerca como el más cercano de sus dos cruces
    calle.d = Math.min(resultado.dist[calle.u], resultado.dist[calle.v]);
    calle.sinCamino = calle.d === Infinity; // está en una parte de la red sin servicios
    calle.p = proximidad(calle.d, red.D);
    calle.inferencia = inferir(calle.severidad, calle.flujo, calle.p);
    calle.Q = calle.inferencia.Q;
    calle.nivel = nivelDe(calle.Q);
    return calle;
  });

  // Orden con el modelo: Q de mayor a menor (empates por id)
  const porQ = [...calles].sort(function (a, b) { return b.Q - a.Q || compararIds(a.id, b.id); });
  porQ.forEach(function (c, i) { c.lugar = i + 1; });

  // Orden con sólo severidad (para comparar)
  const porS = [...calles].sort(function (a, b) { return b.severidad - a.severidad || compararIds(a.id, b.id); });
  porS.forEach(function (c, i) { c.lugarBase = i + 1; });

  return {
    tipo: red.tipo, nombre: red.nombre, grafo: red.grafo, servicios: red.servicios, D: red.D, unidad: red.unidad,
    escalas: red.escalas, // sólo en datos propios
    calles: calles, dijkstra: resultado, ranking: porQ
  };
}

// Red de la cuadrícula para el escenario A, B o C
function redDeEscenario(escenario) {
  const datos = crearEscenario(escenario);
  const servicios = ["H", "E", "C"].map(function (t) { return { tipo: t, nodo: datos.servicios[t] }; });
  return { tipo: "cuadricula", nombre: escenario, grafo: CUADRICULA, calles: datos.calles, servicios: servicios, D: D_MAX, unidad: "cuadra" };
}

// Evalúa un escenario de la cuadrícula
function evaluarEscenario(escenario) {
  const resultado = evaluarRed(redDeEscenario(escenario));
  resultado.escenario = escenario;
  return resultado;
}

// Mapeo lineal de [min, max] a [0, nuevoMax], recortando lo que quede fuera
function escalarLineal(x, min, max, nuevoMax) {
  const t = (x - min) * nuevoMax / (max - min);
  return Math.min(nuevoMax, Math.max(0, t));
}

// Arma una red con los datos validados de los CSV.
// opciones = { sevMin, sevMax, flujoMin, flujoMax, D, lonLat, nombre }
//   - severidad se pasa de [sevMin, sevMax] a [0, 10] y flujo de [flujoMin, flujoMax] a [0, 1000]
//     (se redondean a 2 y 1 decimales)
//   - lonLat: x, y son longitud y latitud; se corrige x por cos(latitud) para que no se vea estirado
//   - y crece hacia arriba (norte), al revés que en la pantalla, por eso se voltea
function redDesdeDatos(datos, opciones) {
  let factorX = 1;
  if (opciones.lonLat) {
    const latMedia = datos.nodos.reduce(function (s, n) { return s + n.y; }, 0) / datos.nodos.length;
    factorX = Math.cos(latMedia * Math.PI / 180);
  }
  const nodosDibujo = datos.nodos.map(function (n) { return { id: n.id, x: n.x * factorX, y: -n.y }; });
  const aristas = datos.calles.map(function (c) { return { u: c.u, v: c.v, peso: c.longitud }; });
  const grafo = construirGrafo(nodosDibujo, aristas);

  const servicios = [];
  datos.nodos.forEach(function (n, i) {
    if (n.servicio) servicios.push({ tipo: n.servicio, nodo: i });
  });

  const fueraDeEscala = [];
  const calles = datos.calles.filter(function (c) { return c.danada; }).map(function (c) {
    if (c.severidad < opciones.sevMin || c.severidad > opciones.sevMax ||
        c.flujo < opciones.flujoMin || c.flujo > opciones.flujoMax) fueraDeEscala.push(c.id);
    return {
      id: c.id, u: c.u, v: c.v, uId: c.uId, vId: c.vId, longitud: c.longitud, costo: c.costo,
      severidadOriginal: c.severidad, flujoOriginal: c.flujo,
      severidad: Math.round(escalarLineal(c.severidad, opciones.sevMin, opciones.sevMax, 10) * 100) / 100,
      flujo: Math.round(escalarLineal(c.flujo, opciones.flujoMin, opciones.flujoMax, 1000) * 10) / 10
    };
  });

  return {
    tipo: "propia", nombre: opciones.nombre || "Mis datos", grafo: grafo, calles: calles, servicios: servicios,
    D: opciones.D, unidad: "m", escalas: opciones, fueraDeEscala: fueraDeEscala, todasLasCalles: datos.calles.length
  };
}

// Cuenta los pares de calles que quedan en distinto orden con sólo la severidad
// y con el modelo (inversiones). Con eso se calcula la tau de Kendall:
// tau = 1 - 2 * inversiones / pares  (1 = mismo orden, -1 = orden al revés)
function contarInversiones(calles) {
  let inversiones = 0;
  for (let i = 0; i < calles.length; i++) {
    for (let j = i + 1; j < calles.length; j++) {
      const a = calles[i], b = calles[j];
      if ((a.lugarBase - b.lugarBase) * (a.lugar - b.lugar) < 0) inversiones++;
    }
  }
  const pares = calles.length * (calles.length - 1) / 2; // C(n, 2)
  return { inversiones: inversiones, pares: pares, tau: 1 - 2 * inversiones / pares };
}

// Nivel de prioridad: la etiqueta de salida con mayor pertenencia en Q
const NIVELES = {
  baja:    { texto: "Baja",    color: "success", accion: "Puede esperar" },
  media:   { texto: "Media",   color: "info",    accion: "Programar la reparación" },
  alta:    { texto: "Alta",    color: "warning", accion: "Reparar pronto" },
  critica: { texto: "Crítica", color: "danger",  accion: "Reparar de inmediato" }
};

// Si Q pertenece igual a dos etiquetas (por ejemplo Q = 27.5 está al 37.5 % en
// "baja" y en "media"), se queda la primera, o sea la menos urgente.
function nivelDe(Q) {
  let mejor = "baja";
  let gradoMejor = -1;
  for (const et in VARIABLES.Q.etiquetas) {
    const g = trapecio(Q, VARIABLES.Q.etiquetas[et]);
    if (g > gradoMejor) {
      gradoMejor = g;
      mejor = et;
    }
  }
  return mejor;
}

// Evalúa un caso inventado por el usuario y lo compara con las calles del escenario
function evaluarCaso(s, f, d, esc) {
  const p = proximidad(d, D_MAX); // los casos se comparan contra la cuadrícula (distancia en cuadras)
  const inferencia = inferir(s, f, p);
  const Q = inferencia.Q;

  // lugar que ocuparía entre las calles del escenario (1 = más urgente).
  // Si empata con una calle, el caso nuevo queda antes que ella.
  const lugar = 1 + esc.calles.filter(function (c) { return c.Q > Q; }).length;
  const lugarSev = 1 + esc.calles.filter(function (c) { return c.severidad > s; }).length;

  // ¿Por qué el modelo la sube o la baja respecto a usar sólo la severidad?
  // La severidad ya está en los dos órdenes, así que sólo el flujo y la
  // proximidad la pueden mover. Se usa la etiqueta que pesa más de 50 %.
  const g = inferencia.grados;
  const suben = [];
  const bajan = [];
  if (g.F.alto > 0.5) suben.push("tiene mucho tráfico");
  if (g.F.bajo > 0.5) bajan.push("tiene poco tráfico");
  if (g.P.alta > 0.5) suben.push("está cerca de un servicio");
  if (g.P.baja > 0.5) bajan.push("está lejos de los servicios");

  return { s: s, f: f, d: d, p: p, inferencia: inferencia, Q: Q, nivel: nivelDe(Q), lugar: lugar, lugarSev: lugarSev, suben: suben, bajan: bajan };
}
