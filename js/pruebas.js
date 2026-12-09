// =====================================================
// pruebas.js
// Pruebas que se ejecutan al abrir la página.
// Se muestran al final de la página y también en la consola (F12).
// =====================================================

function ejecutarPruebas() {
  const resultados = [];

  function probar(nombre, condicion) {
    resultados.push({ nombre: nombre, ok: condicion });
    console.log((condicion ? "OK    " : "FALLA ") + nombre);
  }

  // ---------- Grafo ----------
  probar("El grafo tiene 25 nodos y 40 aristas", NUM_NODOS === 25 && ARISTAS.length === 40);

  probar("El grafo es conexo", bfs(0).every(function (d) { return d < Infinity; }));

  const info = datosGrafo();
  probar("La suma de los grados es 2|E| = 80 (lema del apretón de manos)", info.sumaGrados === 2 * ARISTAS.length);

  probar("El diámetro de la cuadrícula es D = 8", info.diametro === D_MAX);

  // ---------- Dijkstra ----------
  let iguales = true;
  let simetricas = true;
  let cero = true;
  let manhattan = true;
  const tabla = [];
  for (let u = 0; u < NUM_NODOS; u++) tabla.push(dijkstra([u]).dist);
  for (let u = 0; u < NUM_NODOS; u++) {
    const ref = bfs(u);
    if (tabla[u][u] !== 0) cero = false;
    for (let v = 0; v < NUM_NODOS; v++) {
      if (tabla[u][v] !== ref[v]) iguales = false;
      if (tabla[u][v] !== tabla[v][u]) simetricas = false;
      const filas = Math.abs(Math.floor(u / N) - Math.floor(v / N));
      const columnas = Math.abs((u % N) - (v % N));
      if (tabla[u][v] !== filas + columnas) manhattan = false;
    }
  }
  probar("Dijkstra da lo mismo que BFS en los 625 pares", iguales);
  probar("Distancia de un nodo a sí mismo = 0", cero);
  probar("Las distancias son simétricas", simetricas);
  probar("La distancia es |Δfila| + |Δcolumna| (distancia Manhattan)", manhattan);

  // Dijkstra saca cada cruce una vez y en orden de distancia no decreciente
  const pasos = dijkstra(Object.values(SERVICIOS_BASE)).pasos;
  let enOrden = pasos.length === NUM_NODOS;
  for (let i = 1; i < pasos.length; i++) {
    if (pasos[i].distancia < pasos[i - 1].distancia) enOrden = false;
  }
  probar("Dijkstra saca los 25 cruces una vez, de menor a mayor distancia", enOrden);

  // ---------- Proximidad ----------
  probar("Proximidad: p(0) = 100, p(4) = 50, p(8) = 0 y p(12) = 0 (tope D = 8)",
    proximidad(0) === 100 && proximidad(4) === 50 && proximidad(8) === 0 && proximidad(12) === 0);

  // ---------- Sistema difuso ----------
  // cada combinación de niveles cae en exactamente una regla
  let cubre = true;
  for (const s of ["baja", "media", "alta"]) {
    for (const f of ["bajo", "medio", "alto"]) {
      for (const p of ["baja", "media", "alta"]) {
        if (reglasQueCubren(s, f, p).length !== 1) cubre = false;
      }
    }
  }
  probar("Las 15 reglas cubren las 27 combinaciones, cada una exactamente una vez", cubre);

  // centroide dentro de [0, 100] en una rejilla
  let enRango = true;
  for (let s = 0; s <= 10; s += 1) {
    for (let f = 0; f <= 1000; f += 100) {
      for (let p = 0; p <= 100; p += 10) {
        const r = inferir(s, f, p);
        if (r.Q < 0 || r.Q > 100 || r.sinActivacion) enRango = false;
      }
    }
  }
  probar("El centroide da un valor entre 0 y 100 en 1,331 combinaciones", enRango);

  // ---------- Modelo completo ----------
  const r1 = evaluarEscenario("A").calles.map(function (c) { return c.Q; });
  const r2 = evaluarEscenario("A").calles.map(function (c) { return c.Q; });
  probar("Los mismos datos dan siempre el mismo resultado", JSON.stringify(r1) === JSON.stringify(r2));

  const A = evaluarEscenario("A");
  const top = A.ranking.slice(0, 5).map(function (c) { return c.id; }).join(",");
  const q12 = A.calles.find(function (c) { return c.id === 12; }).Q;
  probar("Valores esperados del escenario A: Q de la calle 12 = 88.21 y top 5 = 12, 13, 16, 19, 3",
    Math.abs(q12 - 88.208) < 0.01 && top === "12,13,16,19,3");

  // escenario B: sólo cambian las 5 calles con más tráfico, y su flujo es 1.3 veces el original
  const B = evaluarEscenario("B");
  let bBien = true;
  B.calles.forEach(function (c, i) {
    const antes = A.calles[i];
    const cambia = CALLES_ESCENARIO_B.includes(c.id);
    if (cambia && c.flujo !== Math.min(1000, Math.round(antes.flujo * 1.3))) bBien = false;
    if (!cambia && c.Q !== antes.Q) bBien = false;
  });
  probar("Escenario B: sólo cambian las 5 calles elegidas y su flujo sube 30 %", bBien);

  // escenario C: sólo cambian las calles cuya distancia cambió al mover el hospital
  const C = evaluarEscenario("C");
  let cBien = C.calles.find(function (c) { return c.id === 4; }).d === 0; // la calle 4 toca el cruce 4
  C.calles.forEach(function (c, i) {
    if (c.d === A.calles[i].d && c.Q !== A.calles[i].Q) cBien = false;
  });
  probar("Escenario C: sólo cambian las calles cuya distancia al servicio cambió", cBien);

  return resultados;
}
