// =====================================================
// modelo.js
// Junta el grafo y el sistema difuso:
//   distancia (Dijkstra) -> proximidad -> inferencia -> Q
// =====================================================

// Evalúa un escenario completo
function evaluarEscenario(escenario) {
  const datos = crearEscenario(escenario);
  const resultado = dijkstra(Object.values(datos.servicios));

  const calles = datos.calles.map(function (c) {
    const calle = { ...c };
    // una calle está tan cerca como el más cercano de sus dos cruces
    calle.d = Math.min(resultado.dist[calle.u], resultado.dist[calle.v]);
    calle.p = proximidad(calle.d);
    calle.inferencia = inferir(calle.severidad, calle.flujo, calle.p);
    calle.Q = calle.inferencia.Q;
    calle.nivel = nivelDe(calle.Q);
    return calle;
  });

  // Orden con el modelo: Q de mayor a menor (empates por id)
  const porQ = [...calles].sort(function (a, b) { return b.Q - a.Q || a.id - b.id; });
  porQ.forEach(function (c, i) { c.lugar = i + 1; });

  // Orden con sólo severidad (para comparar)
  const porS = [...calles].sort(function (a, b) { return b.severidad - a.severidad || a.id - b.id; });
  porS.forEach(function (c, i) { c.lugarBase = i + 1; });

  return { escenario: escenario, calles: calles, servicios: datos.servicios, dijkstra: resultado, ranking: porQ };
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
  const p = proximidad(d);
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
