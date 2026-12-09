// =====================================================
// grafo.js
// Red vial como grafo no dirigido G = (V, E, w)
// V = {0, ..., 24} en una cuadrícula de 5x5 y w(e) = 1 (una cuadra).
// Con pesos iguales Dijkstra da lo mismo que BFS, pero se usa Dijkstra
// para que el programa siga sirviendo si las calles tuvieran longitudes
// o tiempos de recorrido distintos (sólo habría que cambiar peso()).
// =====================================================

const N = 5;            // tamaño de la cuadrícula
const NUM_NODOS = N * N;
const D_MAX = 8;        // diámetro de la cuadrícula (4 + 4 pasos)

// Construye la lista de aristas (u, v) entre vecinos inmediatos
function construirAristas() {
  const aristas = [];
  for (let fila = 0; fila < N; fila++) {
    for (let col = 0; col < N; col++) {
      const nodo = fila * N + col;
      if (col < N - 1) aristas.push([nodo, nodo + 1]);   // vecino a la derecha
      if (fila < N - 1) aristas.push([nodo, nodo + N]);  // vecino de abajo
    }
  }
  return aristas;
}

const ARISTAS = construirAristas();

// Lista de adyacencia
const ADYACENCIA = [];
for (let i = 0; i < NUM_NODOS; i++) ADYACENCIA.push([]);
for (const [u, v] of ARISTAS) {
  ADYACENCIA[u].push(v);
  ADYACENCIA[v].push(u);
}

// Peso de la calle entre u y v (por ahora todas valen 1 cuadra)
function peso(u, v) {
  return 1;
}

// Datos básicos del grafo para mostrarlos en la página
function datosGrafo() {
  const grados = ADYACENCIA.map(function (vecinos) { return vecinos.length; });
  const cuantosPorGrado = {}; // cuántos cruces hay de cada grado
  for (const g of grados) cuantosPorGrado[g] = (cuantosPorGrado[g] || 0) + 1;
  const sumaGrados = grados.reduce(function (a, b) { return a + b; }, 0);

  // diámetro = la distancia más grande entre dos cruces
  let diametro = 0;
  for (let u = 0; u < NUM_NODOS; u++) diametro = Math.max(diametro, Math.max(...bfs(u)));

  return { nodos: NUM_NODOS, aristas: ARISTAS.length, cuantosPorGrado: cuantosPorGrado, sumaGrados: sumaGrados, diametro: diametro };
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
// Complejidad: O((V + E) log V)
function dijkstra(fuentes) {
  const dist = new Array(NUM_NODOS).fill(Infinity);
  const predecesor = new Array(NUM_NODOS).fill(-1);
  const visitado = new Array(NUM_NODOS).fill(false);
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
    for (const v of ADYACENCIA[u]) {
      const nueva = d + peso(u, v);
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

// Búsqueda en anchura (BFS): sirve como referencia para probar Dijkstra
function bfs(origen) {
  const dist = new Array(NUM_NODOS).fill(Infinity);
  dist[origen] = 0;
  const cola = [origen];
  while (cola.length > 0) {
    const u = cola.shift();
    for (const v of ADYACENCIA[u]) {
      if (dist[v] === Infinity) {
        dist[v] = dist[u] + 1;
        cola.push(v);
      }
    }
  }
  return dist;
}

// Proximidad p(e) = 100 * (1 - min(d, D) / D)
function proximidad(d) {
  return 100 * (1 - Math.min(d, D_MAX) / D_MAX);
}
