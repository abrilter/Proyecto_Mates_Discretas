// =====================================================
// pruebas.js
// Pruebas que se ejecutan al abrir la página.
// Los resultados también salen en la consola (F12).
// =====================================================

function ejecutarPruebas() {
  const resultados = [];

  function probar(nombre, condicion) {
    resultados.push({ nombre: nombre, ok: condicion });
    console.log((condicion ? "OK    " : "FALLA ") + nombre);
  }

  // 1. Tamaño del grafo
  probar("El grafo tiene 25 nodos y 40 aristas", NUM_NODOS === 25 && ARISTAS.length === 40);

  // 2. Conexo
  probar("El grafo es conexo", bfs(0).every(function (d) { return d < Infinity; }));

  // 3. Dijkstra contra BFS en todos los pares
  let iguales = true;
  let simetricas = true;
  let cero = true;
  const tabla = [];
  for (let u = 0; u < NUM_NODOS; u++) tabla.push(dijkstra([u]).dist);
  for (let u = 0; u < NUM_NODOS; u++) {
    const ref = bfs(u);
    if (tabla[u][u] !== 0) cero = false;
    for (let v = 0; v < NUM_NODOS; v++) {
      if (tabla[u][v] !== ref[v]) iguales = false;
      if (tabla[u][v] !== tabla[v][u]) simetricas = false;
    }
  }
  probar("Dijkstra da lo mismo que BFS en los 625 pares", iguales);
  probar("Distancia de un nodo a sí mismo = 0", cero);
  probar("Las distancias son simétricas", simetricas);

  // 4. Proximidad en [0, 100]
  probar("Proximidad entre 0 y 100 (con el tope D = 8)",
    [0, 4, 8, 12].every(function (d) { return proximidad(d) >= 0 && proximidad(d) <= 100; }));

  // 5. Reglas: cada combinación de niveles cae en exactamente una regla
  let cubre = true;
  for (const s of ["baja", "media", "alta"]) {
    for (const f of ["bajo", "medio", "alto"]) {
      for (const p of ["baja", "media", "alta"]) {
        let cuantas = 0;
        for (const [ant] of REGLAS) {
          const okS = !ant.S || ant.S.includes(s);
          const okF = !ant.F || ant.F.includes(f);
          const okP = !ant.P || ant.P.includes(p);
          if (okS && okF && okP) cuantas++;
        }
        if (cuantas !== 1) cubre = false;
      }
    }
  }
  probar("Las 15 reglas cubren las 27 combinaciones sin contradicciones", cubre);

  // 6. Centroide dentro de [0, 100] en una rejilla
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

  // 7. Determinismo
  const r1 = evaluarEscenario("A").calles.map(function (c) { return c.Q; });
  const r2 = evaluarEscenario("A").calles.map(function (c) { return c.Q; });
  probar("Los mismos datos dan siempre el mismo resultado", JSON.stringify(r1) === JSON.stringify(r2));

  // 8. Mismo resultado que el programa en Python
  const A = evaluarEscenario("A");
  const top = A.ranking.slice(0, 5).map(function (c) { return c.id; }).join(",");
  const q12 = A.calles.find(function (c) { return c.id === 12; }).Q;
  probar("Igual que Python: Q de la calle 12 = 88.21 y top 5 = 12, 13, 16, 19, 3",
    Math.abs(q12 - 88.208) < 0.01 && top === "12,13,16,19,3");

  return resultados;
}
