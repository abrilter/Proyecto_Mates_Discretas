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

  // los grados se cuentan a mano: en una cuadrícula de 5 × 5 hay 4 esquinas, 12 orillas y 9 interiores
  const info = datosGrafo(G);
  probar("Grados: 4 esquinas de grado 2, 12 orillas de grado 3 y 9 interiores de grado 4 (suma = 2|E| = 80)",
    info.cuantosPorGrado[2] === 4 && info.cuantosPorGrado[3] === 12 && info.cuantosPorGrado[4] === 9 && info.sumaGrados === 80);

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

  // Varias fuentes con pesos y un cruce sin camino:
  // 0 —5— 1 —1— 2 —1— 3, fuentes 0 y 3, el cruce 4 está suelto
  const camino = construirGrafo(
    [{ id: 0, x: 0, y: 0 }, { id: 1, x: 1, y: 0 }, { id: 2, x: 2, y: 0 }, { id: 3, x: 3, y: 0 }, { id: 4, x: 4, y: 1 }],
    [{ u: 0, v: 1, peso: 5 }, { u: 1, v: 2, peso: 1 }, { u: 2, v: 3, peso: 1 }]
  );
  const dc = dijkstra(camino, [0, 3]);
  probar("Varias fuentes: cada cruce toma el servicio más cercano (cruce 1 a 2 m por el 3, no a 5 m por el 0) y el cruce suelto queda en ∞",
    dc.dist.join() === [0, 2, 1, 0, Infinity].join() && dc.predecesor[1] === 2 && dc.predecesor[4] === -1);

  // ---------- Proximidad ----------
  probar("Proximidad: p(0) = 100, p(4) = 50, p(8) = 0 y p(12) = 0 (tope D = 8)",
    proximidad(0, 8) === 100 && proximidad(4, 8) === 50 && proximidad(8, 8) === 0 && proximidad(12, 8) === 0);

  // ---------- Sistema difuso ----------
  probar("Funciones de pertenencia en sus bordes: hombros valen 1 en los extremos, triángulos 1 en el pico y 0 en las orillas",
    trapecio(0, [0, 0, 2, 5]) === 1 && trapecio(10, [5, 8, 10, 10]) === 1 && trapecio(5, [2, 5, 5, 8]) === 1 &&
    trapecio(2, [2, 5, 5, 8]) === 0 && trapecio(8, [2, 5, 5, 8]) === 0 && trapecio(3.5, [2, 5, 5, 8]) === 0.5);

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

  // "proximidad baja o media" (suma acotada) debe valer 1 − alta para todo p.
  // Con severidad alta y flujo medio (s = 10, f = 500) la regla R3 se activa justo con ese grado.
  let oBien = true;
  for (let p = 0; p <= 100; p += 2.5) {
    const r = inferir(10, 500, p);
    if (Math.abs(r.activaciones[2] - (1 - r.grados.P.alta)) > 1e-12) oBien = false;
  }
  probar("“Proximidad baja o media” vale 1 − alta en todo el dominio (la O es suma acotada, no máximo)", oBien);

  // Con el máximo, alejarse de 4 a 5 cuadras subía Q de 25.6 a 30.2 (severidad 2.5, flujo 550)
  probar("Alejarse de 4 a 5 cuadras ya no sube la prioridad (severidad 2.5, flujo 550)",
    inferir(2.5, 550, proximidad(5, 8)).Q <= inferir(2.5, 550, proximidad(4, 8)).Q + 1e-9);

  // rango real de Q: siempre se activa alguna regla, y Q queda entre los centroides de "baja" y "crítica"
  const qMin = centroideEtiqueta("baja");
  const qMax = centroideEtiqueta("critica");
  let enRango = true;
  let extremo = { min: 100, max: 0 };
  for (let s = 0; s <= 10; s += 0.5) {
    for (let f = 0; f <= 1000; f += 50) {
      for (let p = 0; p <= 100; p += 5) {
        const r = inferir(s, f, p);
        if (r.sinActivacion || r.Q < qMin - 1e-9 || r.Q > qMax + 1e-9) enRango = false;
        extremo.min = Math.min(extremo.min, r.Q);
        extremo.max = Math.max(extremo.max, r.Q);
      }
    }
  }
  probar("Siempre se activa una regla y Q va de " + qMin.toFixed(1) + " a " + qMax.toFixed(1) +
    " (centroides de “baja” y “crítica”), y llega a los dos extremos",
    enRango && Math.abs(extremo.min - qMin) < 1e-9 && Math.abs(extremo.max - qMax) < 1e-9);

  // Nivel: los cortes son 27.5 (baja/media), 52.5 (media/alta) y ≈ 76.43 (alta/crítica); en un empate gana el menos urgente
  probar("Niveles: 27.5 → baja, 27.6 → media, 52.5 → media, 52.6 → alta, 76 → alta, 77 → crítica",
    nivelDe(27.5) === "baja" && nivelDe(27.6) === "media" && nivelDe(52.5) === "media" && nivelDe(52.6) === "alta" &&
    nivelDe(76) === "alta" && nivelDe(77) === "critica");

  // ---------- Modelo completo ----------
  const A = evaluarEscenario("A");
  const QdeA = function (id) { return A.calles.find(function (c) { return c.id === id; }).Q; };
  const top = A.ranking.slice(0, 5).map(function (c) { return c.id; }).join(",");
  // 12 tiene p = 100; 19 tiene p = 62.5 y usa una regla sin proximidad (R1), que no se recorta por P;
  // 4 tiene p = 62.5 y depende de “baja o media”. Valores revisados con un cálculo independiente en Python.
  probar("Valores esperados del escenario A: Q de las calles 12 = 88.21, 19 = 81.44, 4 = 27.32 y top 5 = 12, 13, 16, 19, 3",
    Math.abs(QdeA(12) - 88.208) < 0.01 && Math.abs(QdeA(19) - 81.44) < 0.01 && Math.abs(QdeA(4) - 27.32) < 0.01 &&
    top === "12,13,16,19,3");

  // ---------- Prueba tu caso ----------
  // mismos datos que la calle 12 (severidad 8.7, flujo 540, 0 cuadras): empata y el caso queda antes (lugar 1);
  // por severidad hay dos calles más graves (16 y 19), así que queda en el lugar 3
  const igual12 = evaluarCaso(8.7, 540, 0, A);
  const minimo = evaluarCaso(0, 0, 8, A);
  probar("Prueba tu caso: un empate queda antes (lugar 1, por severidad lugar 3) y el caso mínimo queda en el lugar 21",
    Math.abs(igual12.Q - QdeA(12)) < 1e-12 && igual12.lugar === 1 && igual12.lugarSev === 3 && minimo.lugar === 21);

  // ---------- Escenario B ----------
  // las 5 calles con flujo más cercano a 500 se calculan aparte y se comparan con CALLES_ESCENARIO_B
  const cercanas500 = CALLES_ORIGINALES.slice().sort(function (a, b) {
    return Math.abs(a.flujo - 500) - Math.abs(b.flujo - 500);
  }).slice(0, 5).map(function (c) { return c.id; }).sort(function (a, b) { return a - b; }).join(",");
  const B = evaluarEscenario("B");
  const QdeB = function (id) { return B.calles.find(function (c) { return c.id === id; }).Q; };
  let bBien = cercanas500 === "10,12,13,14,15";
  const cambianB = [];
  B.calles.forEach(function (c, i) {
    const antes = A.calles[i];
    if (c.Q !== antes.Q) cambianB.push(c.id);
    const elegida = cercanas500.split(",").includes(String(c.id));
    const flujoEsperado = elegida ? Math.min(1000, Math.round(antes.flujo * 1.3)) : antes.flujo;
    if (c.flujo !== flujoEsperado) bBien = false;
  });
  probar("Escenario B: las calles con flujo más cercano a 500 son 10, 12, 13, 14, 15; su flujo sube 30 % y sólo cambia su Q",
    bBien && cambianB.sort(function (a, b) { return a - b; }).join(",") === "10,12,13,14,15");
  probar("Escenario B: calle 10 pasa de 33.14 a 46.37 y la 12 de 88.21 a 87.61",
    Math.abs(QdeB(10) - 46.37) < 0.01 && Math.abs(QdeB(12) - 87.61) < 0.01);

  // ---------- Escenario C ----------
  // distancias calculadas aparte (Manhattan a hospital 4, escuela 12 y centro 24)
  const C = evaluarEscenario("C");
  const QdeC = function (id) { return C.calles.find(function (c) { return c.id === id; }).Q; };
  const manh = function (a, b) {
    return Math.abs(Math.floor(a / N) - Math.floor(b / N)) + Math.abs((a % N) - (b % N));
  };
  let cBien = true;
  for (const c of C.calles) {
    let d = Infinity;
    for (const s of [4, 12, 24]) d = Math.min(d, manh(c.u, s), manh(c.v, s));
    if (c.d !== d) cBien = false;
  }
  probar("Escenario C: las distancias coinciden con la distancia Manhattan al servicio más cercano (hospital en 4)", cBien);
  probar("Escenario C: calle 1 pasa de 46.46 a 33.79 (queda a 3 cuadras) y la 4 de 27.32 a 32.15 (toca el hospital)",
    Math.abs(QdeC(1) - 33.79) < 0.01 && Math.abs(QdeC(4) - 32.15) < 0.01 &&
    C.calles.find(function (c) { return c.id === 1; }).d === 3 && C.calles.find(function (c) { return c.id === 4; }).d === 0);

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

  // una fila con más valores que el encabezado (coma decimal) se rechaza en lugar de recorrer las columnas
  const decimalConComa = validarDatos(EJEMPLO_NODOS_CSV, EJEMPLO_CALLES_CSV + "96,3,4,100,5,3,226,2\n");
  probar("Se rechaza una fila con más valores que el encabezado (por ejemplo, severidad escrita 5,3)",
    decimalConComa.errores.some(function (m) { return m.includes("96") && m.includes("valores"); }));

  // ids de calle que son el mismo número
  const repetidos = validarDatos(EJEMPLO_NODOS_CSV, "id,u,v,longitud_m,severidad,flujo,costo\n1,0,1,100,5,500,\n01,1,2,100,5,500,\n");
  probar("Se rechazan dos calles con el mismo número de id (1 y 01)",
    repetidos.errores.some(function (m) { return m.includes("repetido"); }));

  // números raros
  const raros = validarDatos(EJEMPLO_NODOS_CSV, "id,u,v,longitud_m,severidad,flujo,costo\n1,0,1,Infinity,5,500,\n2,1,2,0x10,5,500,\n");
  probar("Se rechazan longitudes que no son números decimales (Infinity, 0x10)",
    raros.errores.filter(function (m) { return m.includes("longitud_m"); }).length === 2);

  // normalización lineal
  probar("Normalización lineal: severidad 1–5 → 0–10 (1 → 0, 3 → 5, 5 → 10) y se recorta fuera de la escala",
    escalarLineal(1, 1, 5, 10) === 0 && escalarLineal(3, 1, 5, 10) === 5 && escalarLineal(5, 1, 5, 10) === 10 &&
    escalarLineal(7, 1, 5, 10) === 10);

  return resultados;
}
