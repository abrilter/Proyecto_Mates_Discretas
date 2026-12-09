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

// Posición en pixeles de un nodo dentro de un canvas
function posicion(cv, nodo) {
  const margen = cv.width * 0.09;
  const celda = (cv.width - 2 * margen) / (N - 1);
  return { x: margen + (nodo % N) * celda, y: margen + Math.floor(nodo / N) * celda };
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
function dibujarMapa(cv, esc, seleccionada) {
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, cv.width, cv.height);

  for (const [u, v] of ARISTAS) linea(ctx, posicion(cv, u), posicion(cv, v), "#cccccc", 8);

  for (const c of esc.calles) {
    const a = posicion(cv, c.u), b = posicion(cv, c.v);
    if (c.id === seleccionada) linea(ctx, a, b, "black", 16);
    linea(ctx, a, b, colorPrioridad(c.Q), 9);
  }

  for (let n = 0; n < NUM_NODOS; n++) {
    const p = posicion(cv, n);
    circulo(ctx, p.x, p.y, 6, "white");
  }

  for (const c of esc.calles) {
    const a = posicion(cv, c.u), b = posicion(cv, c.v);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    ctx.fillStyle = c.id === seleccionada ? "black" : "white";
    ctx.fillRect(mx - 11, my - 9, 22, 18);
    ctx.strokeStyle = "black";
    ctx.lineWidth = 1;
    ctx.strokeRect(mx - 11, my - 9, 22, 18);
    texto(ctx, c.id, mx, my, c.id === seleccionada ? "white" : "black", 12);
  }

  for (const letra in esc.servicios) {
    const p = posicion(cv, esc.servicios[letra]);
    dibujarIcono(ctx, letra, p.x, p.y, 30);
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
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, cv.width, cv.height);

  for (const [u, v] of ARISTAS) linea(ctx, posicion(cv, u), posicion(cv, v), "#cccccc", 8);

  // bosque de caminos mínimos: cada cruce se une con el cruce del que llegó
  for (let v = 0; v < NUM_NODOS; v++) {
    const p = foto.predecesor[v];
    if (p === -1) continue;
    if (foto.visitado[v]) linea(ctx, posicion(cv, p), posicion(cv, v), "#3399ff", 5);
    else linea(ctx, posicion(cv, p), posicion(cv, v), "#fd7e14", 3, true); // camino provisional
  }

  for (let n = 0; n < NUM_NODOS; n++) {
    const p = posicion(cv, n);
    if (resaltados.includes(n)) {
      circulo(ctx, p.x, p.y, 16, "yellow");
      texto(ctx, foto.dist[n], p.x, p.y, "black", 16);
    } else if (foto.visitado[n]) {
      circulo(ctx, p.x, p.y, 16, "#bbddff");
      texto(ctx, foto.dist[n], p.x, p.y, "black", 16);
    } else if (foto.dist[n] < Infinity) {
      circulo(ctx, p.x, p.y, 16, "#ffd8a8");
      texto(ctx, foto.dist[n], p.x, p.y, "black", 16);
    } else {
      circulo(ctx, p.x, p.y, 16, "white");
      texto(ctx, "?", p.x, p.y, "#555", 14);
    }
  }

  for (const letra in esc.servicios) {
    const p = posicion(cv, esc.servicios[letra]);
    dibujarIcono(ctx, letra, p.x, p.y, 32);
  }
}

// ---------- Diagrama pequeño de un escenario ----------
function dibujarMini(cv, esc) {
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, cv.width, cv.height);

  for (const [u, v] of ARISTAS) linea(ctx, posicion(cv, u), posicion(cv, v), "#dddddd", 3);

  for (const c of esc.calles) {
    const a = posicion(cv, c.u), b = posicion(cv, c.v);
    // en B se marcan en azul las calles con más tráfico
    if (esc.escenario === "B" && CALLES_ESCENARIO_B.includes(c.id)) linea(ctx, a, b, "#0d6efd", 10);
    linea(ctx, a, b, colorPrioridad(c.Q), 4);
  }

  // en C se dibuja dónde estaba el hospital y una flecha a donde se movió
  if (esc.escenario === "C") {
    const antes = posicion(cv, SERVICIOS_BASE.H);
    const ahora = posicion(cv, esc.servicios.H);
    ctx.strokeStyle = "red";
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(antes.x - 9, antes.y - 9, 18, 18);
    ctx.setLineDash([]);
    flecha(ctx, { x: antes.x + 14, y: antes.y - 14 }, { x: ahora.x - 14, y: ahora.y - 14 }, "red");
  }

  for (const letra in esc.servicios) {
    const p = posicion(cv, esc.servicios[letra]);
    dibujarIcono(ctx, letra, p.x, p.y, 18);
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
    const a = posicion(cv, c.u), b = posicion(cv, c.v);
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
