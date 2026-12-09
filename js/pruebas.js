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

  const G = CUADRICULA;
  const n = G.numNodos;

  // ---------- Grafo ----------
  probar("El grafo tiene 25 nodos y 40 aristas", n === 25 && G.aristas.length === 40);

  probar("El grafo es conexo", bfs(G, 0).every(function (d) { return d < Infinity; }));

  const info = datosGrafo(G);
  probar("La suma de los grados es 2|E| = 80 (lema del apretón de manos)", info.sumaGrados === 2 * G.aristas.length);

  probar("El diámetro de la cuadrícula es D = 8", info.diametro === D_MAX);

  // ---------- Dijkstra ----------
  let iguales = true;
  let simetricas = true;
  let cero = true;
  let manhattan = true;
  const tabla = [];
  for (let u = 0; u < n; u++) tabla.push(dijkstra(G, [u]).dist);
  for (let u = 0; u < n; u++) {
    const ref = bfs(G, u);
    if (tabla[u][u] !== 0) cero = false;
    for (let v = 0; v < n; v++) {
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
  const pasos = dijkstra(G, Object.values(SERVICIOS_BASE)).pasos;
  let enOrden = pasos.length === n;
  for (let i = 1; i < pasos.length; i++) {
    if (pasos[i].distancia < pasos[i - 1].distancia) enOrden = false;
  }
  probar("Dijkstra saca los 25 cruces una vez, de menor a mayor distancia", enOrden);

  // Con pesos distintos Dijkstra y BFS ya no coinciden:
  // triángulo 0-1 (1000 m), 0-2 (100 m), 2-1 (100 m): a 1 se llega mejor por 2
  const triangulo = construirGrafo(
    [{ id: 0, x: 0, y: 0 }, { id: 1, x: 1, y: 0 }, { id: 2, x: 0, y: 1 }],
    [{ u: 0, v: 1, peso: 1000 }, { u: 0, v: 2, peso: 100 }, { u: 2, v: 1, peso: 100 }]
  );
  const dt = dijkstra(triangulo, [0]);
  probar("Con pesos, Dijkstra toma el camino más corto en metros (200 m por 2) y no el de menos calles",
    dt.dist[1] === 200 && dt.predecesor[1] === 2 && bfs(triangulo, 0)[1] === 1);

  // ---------- Proximidad ----------
  probar("Proximidad: p(0) = 100, p(4) = 50, p(8) = 0 y p(12) = 0 (tope D = 8)",
    proximidad(0, 8) === 100 && proximidad(4, 8) === 50 && proximidad(8, 8) === 0 && proximidad(12, 8) === 0);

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

  // ---------- Datos propios (CSV) ----------
  const ESCALAS_EJEMPLO = { sevMin: 0, sevMax: 10, flujoMin: 0, flujoMax: 1000, D: 800, lonLat: false };
  const ej = validarDatos(EJEMPLO_NODOS_CSV, EJEMPLO_CALLES_CSV);
  let mismoQ = ej.errores.length === 0;
  let mismoOrden = false;
  if (mismoQ) {
    const M = evaluarRed(redDesdeDatos(ej, ESCALAS_EJEMPLO));
    mismoQ = M.calles.length === A.calles.length && A.calles.every(function (a) {
      const m = M.calles.find(function (c) { return c.id === a.id; });
      return m !== undefined && m.Q === a.Q && m.d === a.d * 100;
    });
    mismoOrden = M.ranking.map(function (c) { return c.id; }).join() === A.ranking.map(function (c) { return c.id; }).join();
  }
  probar("Los CSV de ejemplo (calles de 100 m, D = 800 m) dan exactamente la misma Q que el escenario A en las 20 calles", mismoQ);
  probar("Los CSV de ejemplo dan el mismo orden de reparación que el escenario A", mismoOrden);

  // una calle con un nodo que no existe se rechaza
  const callesMalas = EJEMPLO_CALLES_CSV + "99,3,777,100,5,500,1\n";
  const malo = validarDatos(EJEMPLO_NODOS_CSV, callesMalas);
  probar("Se rechaza una calle cuyo nodo v = 777 no existe",
    malo.errores.some(function (m) { return m.includes("777") && m.includes("no existe"); }));

  // longitud negativa y texto en un número
  const malo2 = validarDatos(EJEMPLO_NODOS_CSV, EJEMPLO_CALLES_CSV + "98,3,4,-50,5,500,1\n97,3,4,100,cinco,500,1\n");
  probar("Se rechazan una longitud negativa y una severidad que no es número",
    malo2.errores.some(function (m) { return m.includes("longitud_m"); }) &&
    malo2.errores.some(function (m) { return m.includes("severidad no es un número"); }));

  // columnas en otro orden, punto y coma, saltos de línea de Windows y BOM
  const nodosRaros = "﻿Servicio;Y;X;ID\r\nhospital;0;0;a\r\n;0;100;b\r\n";
  const callesRaras = "costo;flujo;severidad;longitud_m;v;u;id\r\n;500;5;100;b;a;c1\r\n\r\n";
  const raro = validarDatos(nodosRaros, callesRaras);
  probar("El lector de CSV acepta columnas en otro orden, punto y coma, saltos de Windows y BOM",
    raro.errores.length === 0 && raro.nodos.length === 2 && raro.calles.length === 1 && raro.calles[0].u === 0 &&
    raro.nodos[0].servicio === "H");

  // red desconectada: la calle de la otra componente queda sin camino y con proximidad 0
  const nodosSeparados = "id,x,y,servicio\n1,0,0,hospital\n2,100,0,\n3,500,0,\n4,600,0,\n";
  const callesSeparadas = "id,u,v,longitud_m,severidad,flujo,costo\nA,1,2,100,5,500,\nB,3,4,100,5,500,\n";
  const sep = evaluarRed(redDesdeDatos(validarDatos(nodosSeparados, callesSeparadas), ESCALAS_EJEMPLO));
  const calleB = sep.calles.find(function (c) { return c.id === "B"; });
  probar("En una red desconectada, la calle sin camino a un servicio queda marcada y con proximidad 0",
    calleB.sinCamino && calleB.p === 0 && datosGrafo(sep.grafo).componentes === 2);

  // normalización lineal
  probar("Normalización lineal: severidad 1–5 → 0–10 (1 → 0, 3 → 5, 5 → 10) y se recorta fuera de la escala",
    escalarLineal(1, 1, 5, 10) === 0 && escalarLineal(3, 1, 5, 10) === 5 && escalarLineal(5, 1, 5, 10) === 10 &&
    escalarLineal(7, 1, 5, 10) === 10);

  return resultados;
}
