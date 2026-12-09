// =====================================================
// mapa.js
// Dibuja la red en un <canvas>. Se usa para:
//   - el mapa principal (calles dañadas con su prioridad)
//   - el mapa de Dijkstra (distancia de cada cruce)
//   - los diagramas pequeños de los escenarios
// =====================================================

const COLOR_SERVICIO = { H: "red", E: "blue", C: "green" };

// Color según la prioridad: amarillo (bajo) a rojo (alto)
function colorPrioridad(q) {
  const t = Math.max(0, Math.min(1, q / 100));
  const verde = Math.round(220 * (1 - t));
  return "rgb(255," + verde + ",0)";
}

// Posición en pixeles de un nodo dentro de un canvas.
// grafo.lugar ya tiene x, y entre 0 y 1 con la proporción respetada (ver construirGrafo).
function posicion(cv, grafo, nodo) {
  const margen = cv.width * 0.09;
  const ancho = cv.width - 2 * margen;
  return { x: margen + grafo.lugar[nodo].x * ancho, y: margen + grafo.lugar[nodo].y * ancho };
}

// Tamaños según cuántos nodos hay (con una red grande todo se dibuja más chico)
function tamanos(grafo) {
  const n = grafo.numNodos;
  if (n <= 30) return { calle: 9, nodo: 6, circulo: 16, icono: 30, letra: 16 };
  if (n <= 100) return { calle: 6, nodo: 4, circulo: 11, icono: 22, letra: 10 };
  return { calle: 3, nodo: 2, circulo: 4, icono: 14, letra: 0 }; // letra 0 = sin números
}

// Texto corto de una distancia para dibujarla dentro de un círculo
function distanciaCorta(d) {
  return Number.isInteger(d) ? d : Math.round(d);
}

function linea(ctx, a, b, color, grosor, punteada) {
  ctx.strokeStyle = color;
  ctx.lineWidth = grosor;
  ctx.setLineDash(punteada ? [6, 5] : []);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function circulo(ctx, x, y, r, relleno) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = relleno;
  ctx.fill();
  ctx.strokeStyle = "black";
  ctx.lineWidth = 1;
  ctx.stroke();
}

function texto(ctx, t, x, y, color, tam) {
  ctx.fillStyle = color;
  ctx.font = tam + "px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(t, x, y);
}

// Dibuja el icono de un servicio centrado en (x, y).
// tipo: "H" hospital, "E" escuela, "C" centro. tam = lado del icono en pixeles.
function dibujarIcono(ctx, tipo, x, y, tam) {
  const color = COLOR_SERVICIO[tipo];
  const s = tam;
  const izq = x - s / 2, arriba = y - s / 2;
  ctx.setLineDash([]);
  ctx.lineWidth = Math.max(1, s / 16);

  if (tipo === "H") {
    // cuadro rojo con una cruz blanca
    ctx.fillStyle = color;
    ctx.fillRect(izq, arriba, s, s);
    ctx.fillStyle = "white";
    const largo = s * 0.64, ancho = s * 0.22;
    ctx.fillRect(x - ancho / 2, y - largo / 2, ancho, largo);
    ctx.fillRect(x - largo / 2, y - ancho / 2, largo, ancho);
    return;
  }

  // fondo blanco con borde del color del servicio (para que se vea sobre las calles)
  ctx.fillStyle = "white";
  ctx.fillRect(izq, arriba, s, s);
  ctx.strokeStyle = color;
  ctx.strokeRect(izq, arriba, s, s);

  if (tipo === "E") {
    // escuela: techo en triángulo, edificio, puerta, ventanas y banderita
    ctx.fillStyle = color;
    triangulo(ctx, x - s * 0.40, y - s * 0.04, x, y - s * 0.28, x + s * 0.40, y - s * 0.04);
    ctx.fillRect(x - s * 0.32, y - s * 0.05, s * 0.64, s * 0.40);
    ctx.fillStyle = "white";
    ctx.fillRect(x - s * 0.07, y + s * 0.14, s * 0.14, s * 0.21);  // puerta
    ctx.fillRect(x - s * 0.24, y + s * 0.03, s * 0.11, s * 0.11);  // ventana izquierda
    ctx.fillRect(x + s * 0.13, y + s * 0.03, s * 0.11, s * 0.11);  // ventana derecha
    // asta y bandera
    ctx.strokeStyle = "black";
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.28);
    ctx.lineTo(x, y - s * 0.46);
    ctx.stroke();
    ctx.fillStyle = "red";
    triangulo(ctx, x, y - s * 0.46, x + s * 0.20, y - s * 0.41, x, y - s * 0.35);
  } else if (tipo === "C") {
    // centro: edificio con frontón, columnas y escalón (palacio municipal)
    ctx.fillStyle = color;
    triangulo(ctx, x - s * 0.42, y - s * 0.16, x, y - s * 0.40, x + s * 0.42, y - s * 0.16);
    ctx.fillRect(x - s * 0.40, y - s * 0.16, s * 0.80, s * 0.08);   // viga
    for (const cx of [-0.29, -0.10, 0.10, 0.29]) {
      ctx.fillRect(x + s * cx - s * 0.055, y - s * 0.08, s * 0.11, s * 0.34); // columna
    }
    ctx.fillRect(x - s * 0.44, y + s * 0.26, s * 0.88, s * 0.10);   // escalón
  }
}

function triangulo(ctx, x1, y1, x2, y2, x3, y3) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
}

// Dibuja los iconos de las leyendas: <canvas data-icono="H">
function dibujarLeyendas() {
  for (const cv of document.querySelectorAll("canvas[data-icono]")) {
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    dibujarIcono(ctx, cv.dataset.icono, cv.width / 2, cv.height / 2, cv.width - 2);
  }
}

// ---------- Mapa principal ----------
// seleccionada = id de la calle elegida
function dibujarMapa(cv, esc, seleccionada) {
  const ctx = cv.getContext("2d");
  const grafo = esc.grafo;
  const t = tamanos(grafo);
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, cv.width, cv.height);

  for (const a of grafo.aristas) linea(ctx, posicion(cv, grafo, a.u), posicion(cv, grafo, a.v), "#cccccc", t.calle - 1);

  for (const c of esc.calles) {
    const a = posicion(cv, grafo, c.u), b = posicion(cv, grafo, c.v);
    if (c.id === seleccionada) linea(ctx, a, b, "black", t.calle + 7);
    linea(ctx, a, b, colorPrioridad(c.Q), t.calle);
  }

  for (let n = 0; n < grafo.numNodos; n++) {
    const p = posicion(cv, grafo, n);
    circulo(ctx, p.x, p.y, t.nodo, "white");
  }

  // número de cada calle (sólo si no son demasiadas, si no se encima todo)
  for (const c of esc.calles) {
    if (esc.calles.length > 60 && c.id !== seleccionada) continue;
    const a = posicion(cv, grafo, c.u), b = posicion(cv, grafo, c.v);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const etiqueta = String(c.id);
    const ancho = Math.max(22, etiqueta.length * 8 + 6);
    ctx.fillStyle = c.id === seleccionada ? "black" : "white";
    ctx.fillRect(mx - ancho / 2, my - 9, ancho, 18);
    ctx.strokeStyle = "black";
    ctx.lineWidth = 1;
    ctx.strokeRect(mx - ancho / 2, my - 9, ancho, 18);
    texto(ctx, etiqueta, mx, my, c.id === seleccionada ? "white" : "black", 12);
  }

  for (const s of esc.servicios) {
    const p = posicion(cv, grafo, s.nodo);
    dibujarIcono(ctx, s.tipo, p.x, p.y, t.icono);
  }
}

// ---------- Mapa de Dijkstra ----------
// foto = { dist, predecesor, visitado } en un momento de la búsqueda
// resaltados = cruces que se pintan de amarillo (los de este paso)
//   - visitado: distancia definitiva (azul claro)
//   - no visitado pero con distancia: está en la cola (naranja, provisional)
//   - sin distancia: todavía no se alcanza (?)
function dibujarDijkstra(cv, esc, foto, resaltados) {
  const ctx = cv.getContext("2d");
  const grafo = esc.grafo;
  const t = tamanos(grafo);
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, cv.width, cv.height);

  for (const a of grafo.aristas) linea(ctx, posicion(cv, grafo, a.u), posicion(cv, grafo, a.v), "#cccccc", t.calle - 1);

  // bosque de caminos mínimos: cada cruce se une con el cruce del que llegó
  for (let v = 0; v < grafo.numNodos; v++) {
    const p = foto.predecesor[v];
    if (p === -1) continue;
    if (foto.visitado[v]) linea(ctx, posicion(cv, grafo, p), posicion(cv, grafo, v), "#3399ff", Math.max(2, t.calle - 4));
    else linea(ctx, posicion(cv, grafo, p), posicion(cv, grafo, v), "#fd7e14", 2, true); // camino provisional
  }

  for (let n = 0; n < grafo.numNodos; n++) {
    const p = posicion(cv, grafo, n);
    let relleno = "white";
    if (resaltados.includes(n)) relleno = "yellow";
    else if (foto.visitado[n]) relleno = "#bbddff";
    else if (foto.dist[n] < Infinity) relleno = "#ffd8a8";
    circulo(ctx, p.x, p.y, t.circulo, relleno);
    if (t.letra === 0) continue;
    if (foto.dist[n] < Infinity) {
      const etiqueta = String(distanciaCorta(foto.dist[n]));
      const tam = etiqueta.length >= 4 ? t.letra * 0.7 : etiqueta.length === 3 ? t.letra * 0.85 : t.letra;
      texto(ctx, etiqueta, p.x, p.y, "black", tam);
    } else {
      texto(ctx, "?", p.x, p.y, "#555", t.letra - 2);
    }
  }

  for (const s of esc.servicios) {
    const p = posicion(cv, grafo, s.nodo);
    dibujarIcono(ctx, s.tipo, p.x, p.y, t.icono + 2);
  }

  // números de los cruces al final, para que no los tapen los íconos
  if (t.letra === 0) return;
  for (let n = 0; n < grafo.numNodos; n++) {
    const p = posicion(cv, grafo, n);
    numeroCruce(ctx, grafo.nodos[n].id, p.x - t.circulo - 6, p.y - t.circulo - 6);
  }
}

// Número del cruce, chiquito y arriba a la izquierda del círculo (para seguir el texto de Dijkstra)
function numeroCruce(ctx, id, x, y) {
  const etiqueta = String(id);
  ctx.font = "11px Arial";
  const ancho = ctx.measureText(etiqueta).width + 4;
  ctx.fillStyle = "white";
  ctx.fillRect(x - ancho / 2, y - 7, ancho, 13);
  texto(ctx, etiqueta, x, y, "#495057", 11);
}

// ---------- Diagrama pequeño de un escenario (A, B o C) ----------
function dibujarMini(cv, esc) {
  const ctx = cv.getContext("2d");
  const grafo = esc.grafo;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, cv.width, cv.height);

  for (const a of grafo.aristas) linea(ctx, posicion(cv, grafo, a.u), posicion(cv, grafo, a.v), "#dddddd", 3);

  for (const c of esc.calles) {
    const a = posicion(cv, grafo, c.u), b = posicion(cv, grafo, c.v);
    // en B se marcan en azul las calles con más tráfico
    if (esc.escenario === "B" && CALLES_ESCENARIO_B.includes(c.id)) linea(ctx, a, b, "#0d6efd", 10);
    linea(ctx, a, b, colorPrioridad(c.Q), 4);
  }

  // en C se dibuja dónde estaba el hospital y una flecha a donde se movió
  if (esc.escenario === "C") {
    const hospital = esc.servicios.find(function (s) { return s.tipo === "H"; });
    const antes = posicion(cv, grafo, SERVICIOS_BASE.H);
    const ahora = posicion(cv, grafo, hospital.nodo);
    ctx.strokeStyle = "red";
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(antes.x - 9, antes.y - 9, 18, 18);
    ctx.setLineDash([]);
    flecha(ctx, { x: antes.x + 14, y: antes.y - 14 }, { x: ahora.x - 14, y: ahora.y - 14 }, "red");
  }

  for (const s of esc.servicios) {
    const p = posicion(cv, grafo, s.nodo);
    dibujarIcono(ctx, s.tipo, p.x, p.y, 18);
  }
}

// ---------- Red de ejemplo de la introducción ----------
// Toda la cuadrícula en gris claro, las calles dañadas en gris oscuro y los servicios
// (no se usa rojo porque en el resto de la página el color es la prioridad)
function dibujarRedEjemplo(cv, esc) {
  const ctx = cv.getContext("2d");
  const grafo = esc.grafo;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, cv.width, cv.height);

  for (const a of grafo.aristas) linea(ctx, posicion(cv, grafo, a.u), posicion(cv, grafo, a.v), "#cccccc", 4);
  for (const c of esc.calles) linea(ctx, posicion(cv, grafo, c.u), posicion(cv, grafo, c.v), "#343a40", 4);

  for (let n = 0; n < grafo.numNodos; n++) {
    const p = posicion(cv, grafo, n);
    circulo(ctx, p.x, p.y, 3.5, "white");
  }

  for (const s of esc.servicios) {
    const p = posicion(cv, grafo, s.nodo);
    dibujarIcono(ctx, s.tipo, p.x, p.y, 22);
  }
}

function flecha(ctx, a, b, color) {
  // línea curva hacia arriba
  const cx = (a.x + b.x) / 2, cy = a.y - 18;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(cx, cy, b.x, b.y);
  ctx.stroke();
  // punta
  const ang = Math.atan2(b.y - cy, b.x - cx);
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x - 9 * Math.cos(ang - 0.4), b.y - 9 * Math.sin(ang - 0.4));
  ctx.lineTo(b.x - 9 * Math.cos(ang + 0.4), b.y - 9 * Math.sin(ang + 0.4));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

// Devuelve el id de la calle dañada más cercana al clic (o null)
function calleEnClic(cv, evento, esc) {
  const rect = cv.getBoundingClientRect();
  const escala = cv.width / rect.width;
  const x = (evento.clientX - rect.left) * escala;
  const y = (evento.clientY - rect.top) * escala;

  let mejor = null;
  // tolerancia: 20 pixeles de pantalla (en celular el canvas se ve más chico,
  // así que en pixeles del canvas la tolerancia crece con la escala)
  let menorDistancia = 20 * Math.max(1, escala);
  for (const c of esc.calles) {
    const a = posicion(cv, esc.grafo, c.u), b = posicion(cv, esc.grafo, c.v);
    // distancia de un punto a un segmento
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
    const dist = Math.hypot(x - (a.x + t * dx), y - (a.y + t * dy));
    if (dist < menorDistancia) {
      menorDistancia = dist;
      mejor = c.id;
    }
  }
  return mejor;
}
