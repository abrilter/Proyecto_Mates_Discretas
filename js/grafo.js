// =====================================================
// grafo.js
// Red vial como grafo no dirigido G = (V, E, w).
//   - construirGrafo(nodos, aristas): cualquier red (por ejemplo, la de un CSV),
//     con w(e) = longitud de la calle.
//   - construirCuadricula(): la red de 5x5 de los escenarios A, B y C,
//     con w(e) = 1 (una cuadra).
// Dijkstra funciona igual para las dos. Con pesos iguales da lo mismo que BFS;
// con longitudes distintas ya no (ver las pruebas).
// =====================================================

const N = 5;      // tamaño de la cuadrícula
const D_MAX = 8;  // diámetro de la cuadrícula (4 + 4 cuadras); es el D de la proximidad en A, B y C

// nodos:   [{ id, x, y }]          (x, y sirven para dibujar)
// aristas: [{ u, v, peso }]        (u y v son posiciones en el arreglo de nodos)
function construirGrafo(nodos, aristas) {
  const adyacencia = [];
  for (let i = 0; i < nodos.length; i++) adyacencia.push([]);
  for (const a of aristas) {
    adyacencia[a.u].push({ v: a.v, peso: a.peso });
    adyacencia[a.v].push({ v: a.u, peso: a.peso });
  }

  // posiciones entre 0 y 1 para dibujar, respetando la proporción (la escala es la misma en x y en y)
  const xs = nodos.map(function (n) { return n.x; });
  const ys = nodos.map(function (n) { return n.y; });
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const lado = Math.max(maxX - minX, maxY - minY) || 1;
  const sobraX = (1 - (maxX - minX) / lado) / 2; // para centrar el dibujo
  const sobraY = (1 - (maxY - minY) / lado) / 2;
  const lugar = nodos.map(function (n) {
    return { x: sobraX + (n.x - minX) / lado, y: sobraY + (n.y - minY) / lado };
  });

  return { numNodos: nodos.length, nodos: nodos, aristas: aristas, adyacencia: adyacencia, lugar: lugar };
}

// La cuadrícula de 5x5: el nodo i está en la fila floor(i / 5) y la columna i % 5
function construirCuadricula() {
  const nodos = [];
  const aristas = [];
  for (let fila = 0; fila < N; fila++) {
    for (let col = 0; col < N; col++) {
      const nodo = fila * N + col;
      nodos.push({ id: nodo, x: col, y: fila });
      if (col < N - 1) aristas.push({ u: nodo, v: nodo + 1, peso: 1 });   // vecino a la derecha
      if (fila < N - 1) aristas.push({ u: nodo, v: nodo + N, peso: 1 });  // vecino de abajo
    }
  }
  return construirGrafo(nodos, aristas);
}

const CUADRICULA = construirCuadricula();

// Datos básicos del grafo para mostrarlos en la página
function datosGrafo(grafo) {
  const grados = grafo.adyacencia.map(function (vecinos) { return vecinos.length; });
  const cuantosPorGrado = {}; // cuántos cruces hay de cada grado
  for (const g of grados) cuantosPorGrado[g] = (cuantosPorGrado[g] || 0) + 1;
  const sumaGrados = grados.reduce(function (a, b) { return a + b; }, 0);

  // componentes conexas: se lanza un BFS desde cada nodo que todavía no tiene componente
  const componente = new Array(grafo.numNodos).fill(-1);
  let componentes = 0;
  for (let s = 0; s < grafo.numNodos; s++) {
    if (componente[s] !== -1) continue;
    const dist = bfs(grafo, s);
    for (let v = 0; v < grafo.numNodos; v++) if (dist[v] < Infinity) componente[v] = componentes;
    componentes++;
  }

  // diámetro en número de calles (sólo si es conexo y no es muy grande)
  let diametro = null;
  if (componentes === 1 && grafo.numNodos <= 400) {
    diametro = 0;
    for (let u = 0; u < grafo.numNodos; u++) diametro = Math.max(diametro, Math.max(...bfs(grafo, u)));
  }

  const pesos = grafo.aristas.map(function (a) { return a.peso; });
  return {
    nodos: grafo.numNodos, aristas: grafo.aristas.length, cuantosPorGrado: cuantosPorGrado, sumaGrados: sumaGrados,
    componentes: componentes, diametro: diametro, pesoMin: Math.min(...pesos), pesoMax: Math.max(...pesos)
  };
}

// ---------- Cola de prioridad (montículo binario mínimo) ----------
class ColaPrioridad {
  constructor() {
    this.datos = []; // cada elemento es [distancia, nodo]
  }

  estaVacia() {
    return this.datos.length === 0;
  }

  insertar(distancia, nodo) {
    this.datos.push([distancia, nodo]);
    let i = this.datos.length - 1;
    // subir mientras el padre sea mayor
    while (i > 0) {
      const padre = Math.floor((i - 1) / 2);
      if (this.datos[padre][0] <= this.datos[i][0]) break;
      [this.datos[padre], this.datos[i]] = [this.datos[i], this.datos[padre]];
      i = padre;
    }
  }

  extraerMinimo() {
    const minimo = this.datos[0];
    const ultimo = this.datos.pop();
    if (this.datos.length > 0) {
      this.datos[0] = ultimo;
      let i = 0;
      // bajar mientras algún hijo sea menor
      while (true) {
        const izq = 2 * i + 1;
        const der = 2 * i + 2;
        let menor = i;
        if (izq < this.datos.length && this.datos[izq][0] < this.datos[menor][0]) menor = izq;
        if (der < this.datos.length && this.datos[der][0] < this.datos[menor][0]) menor = der;
        if (menor === i) break;
        [this.datos[menor], this.datos[i]] = [this.datos[i], this.datos[menor]];
        i = menor;
      }
    }
    return minimo;
  }

  // copia de lo que hay en la cola (para mostrarlo en la animación)
  contenido() {
    return this.datos.map(function (x) { return [x[0], x[1]]; });
  }
}

// ---------- Dijkstra con varias fuentes ----------
// Equivale a un supernodo unido a todas las fuentes con peso 0.
// Necesita pesos no negativos (por eso se rechazan longitudes <= 0 en los CSV).
// Complejidad: O((V + E) log V)
function dijkstra(grafo, fuentes) {
  const n = grafo.numNodos;
  const dist = new Array(n).fill(Infinity);
  const predecesor = new Array(n).fill(-1);
  const visitado = new Array(n).fill(false);
  const pasos = []; // una "foto" por cada cruce que se saca de la cola (para la animación)
  const cola = new ColaPrioridad();
  let inserciones = 0;

  for (const f of fuentes) {
    dist[f] = 0;
    cola.insertar(0, f);
    inserciones++;
  }

  while (!cola.estaVacia()) {
    const [d, u] = cola.extraerMinimo();
    if (visitado[u]) continue; // entrada vieja: ya se había encontrado un camino más corto
    visitado[u] = true;

    const actualizados = []; // vecinos cuya distancia mejoró en este paso
    for (const arista of grafo.adyacencia[u]) {
      const v = arista.v;
      const nueva = d + arista.peso;
      if (nueva < dist[v]) {
        dist[v] = nueva;
        predecesor[v] = u;
        cola.insertar(nueva, v);
        inserciones++;
        actualizados.push(v);
      }
    }

    pasos.push({
      nodo: u,
      distancia: d,
      actualizados: actualizados,
      dist: dist.slice(),
      predecesor: predecesor.slice(),
      visitado: visitado.slice(),
      cola: cola.contenido()
    });
  }

  return { dist: dist, predecesor: predecesor, pasos: pasos, inserciones: inserciones };
}

// Búsqueda en anchura (BFS): cuenta calles, sin pesos.
// Sirve como referencia para probar Dijkstra y para las componentes conexas.
function bfs(grafo, origen) {
  const dist = new Array(grafo.numNodos).fill(Infinity);
  dist[origen] = 0;
  const cola = [origen];
  let inicio = 0; // en lugar de shift(), que es lento con muchos nodos
  while (inicio < cola.length) {
    const u = cola[inicio++];
    for (const arista of grafo.adyacencia[u]) {
      if (dist[arista.v] === Infinity) {
        dist[arista.v] = dist[u] + 1;
        cola.push(arista.v);
      }
    }
  }
  return dist;
}

// Proximidad p(e) = 100 * (1 - min(d, D) / D)
// D = 8 cuadras en A, B y C; en datos propios D está en metros (2000 por defecto).
// Si no hay camino (d = infinito) la proximidad es 0.
function proximidad(d, D) {
  return 100 * (1 - Math.min(d, D) / D);
}
