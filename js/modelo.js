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

// Nivel de prioridad: la etiqueta de salida con mayor pertenencia en Q
const NIVELES = {
  baja:    { texto: "Baja",    color: "success", accion: "Puede esperar" },
  media:   { texto: "Media",   color: "info",    accion: "Programar la reparación" },
  alta:    { texto: "Alta",    color: "warning", accion: "Reparar pronto" },
  critica: { texto: "Crítica", color: "danger",  accion: "Reparar de inmediato" }
};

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
function evaluarCaso(s, f, d, estado) {
  const p = proximidad(d);
  const inferencia = inferir(s, f, p);
  const Q = inferencia.Q;

  // lugar que ocuparía entre las calles del escenario (1 = más urgente)
  const lugar = 1 + estado.calles.filter(function (c) { return c.Q > Q; }).length;
  const lugarSev = 1 + estado.calles.filter(function (c) { return c.severidad > s; }).length;

  // razones en palabras
  const razones = [];
  if (s >= 7) razones.push("el daño es grave");
  if (s <= 3) razones.push("el daño es leve");
  if (f >= 600) razones.push("tiene mucho tráfico");
  if (f <= 250) razones.push("tiene poco tráfico");
  if (d <= 1) razones.push("está cerca de un servicio");
  if (d >= 4) razones.push("está lejos de los servicios");

  return { s: s, f: f, d: d, p: p, inferencia: inferencia, Q: Q, nivel: nivelDe(Q), lugar: lugar, lugarSev: lugarSev, razones: razones };
}
