// =====================================================
// difuso.js
// Sistema de inferencia difusa tipo Mamdani
//  - AND = mínimo
//  - OR (dentro de una variable, p. ej. "proximidad baja o media") = suma acotada: min(1, suma)
//  - Implicación por recorte = mínimo
//  - Agregación = máximo
//  - Defuzzificación por centroide en q = 0, 1, ..., 100
// =====================================================

// Funciones de pertenencia: todas se guardan como trapecio [a, b, c, d]
// (un triángulo es un trapecio con b = c)
const VARIABLES = {
  S: {
    nombre: "severidad", min: 0, max: 10,
    etiquetas: { baja: [0, 0, 2, 5], media: [2, 5, 5, 8], alta: [5, 8, 10, 10] }
  },
  F: {
    nombre: "flujo", min: 0, max: 1000,
    etiquetas: { bajo: [0, 0, 200, 500], medio: [200, 500, 500, 800], alto: [500, 800, 1000, 1000] }
  },
  P: {
    nombre: "proximidad", min: 0, max: 100,
    etiquetas: { baja: [0, 0, 25, 50], media: [25, 50, 50, 75], alta: [50, 75, 100, 100] }
  },
  Q: {
    nombre: "prioridad", min: 0, max: 100,
    etiquetas: { baja: [0, 0, 15, 35], media: [20, 40, 40, 60], alta: [45, 65, 65, 85], critica: [70, 85, 100, 100] }
  }
};

// Grado de pertenencia de x a un trapecio [a, b, c, d]
function trapecio(x, params) {
  const [a, b, c, d] = params;
  if (b > a && x > a && x < b) return (x - a) / (b - a);   // lado que sube
  if (x >= b && x <= c) return 1;                          // parte plana
  if (d > c && x > c && x < d) return (d - x) / (d - c);   // lado que baja
  return 0;
}

// Base de 15 reglas. Cubren las 27 combinaciones de niveles una sola vez.
// Formato: [ antecedente, consecuente ]
const REGLAS = [
  [{ S: ["alta"], F: ["alto"] }, "critica"],
  [{ S: ["alta"], F: ["medio"], P: ["alta"] }, "critica"],
  [{ S: ["alta"], F: ["medio"], P: ["baja", "media"] }, "alta"],
  [{ S: ["alta"], F: ["bajo"], P: ["alta"] }, "alta"],
  [{ S: ["alta"], F: ["bajo"], P: ["baja", "media"] }, "media"],   // alta severidad, bajo tránsito
  [{ S: ["media"], F: ["alto"], P: ["media", "alta"] }, "alta"],
  [{ S: ["media"], F: ["alto"], P: ["baja"] }, "media"],
  [{ S: ["media"], F: ["medio"] }, "media"],
  [{ S: ["media"], F: ["bajo"], P: ["alta"] }, "media"],
  [{ S: ["media"], F: ["bajo"], P: ["baja", "media"] }, "baja"],
  [{ S: ["baja"], F: ["alto"] }, "media"],
  [{ S: ["baja"], F: ["medio"], P: ["alta"] }, "media"],            // baja severidad, alta proximidad
  [{ S: ["baja"], F: ["medio"], P: ["baja", "media"] }, "baja"],
  [{ S: ["baja"], F: ["bajo"], P: ["alta"] }, "baja"],              // baja severidad, alta proximidad
  [{ S: ["baja"], F: ["bajo"], P: ["baja", "media"] }, "baja"]
];

// Reglas que cubren una combinación de etiquetas (s, f, p).
// Con una buena base de reglas siempre debe salir exactamente una.
function reglasQueCubren(s, f, p) {
  const indices = [];
  REGLAS.forEach(function (regla, i) {
    const ant = regla[0];
    const okS = !ant.S || ant.S.includes(s);
    const okF = !ant.F || ant.F.includes(f);
    const okP = !ant.P || ant.P.includes(p);
    if (okS && okF && okP) indices.push(i);
  });
  return indices;
}

// Texto legible de una regla
function textoRegla(i) {
  const [ant, cons] = REGLAS[i];
  const partes = [];
  for (const k in ant) {
    partes.push(VARIABLES[k].nombre + " es " + ant[k].join(" o "));
  }
  const nombreCons = cons === "critica" ? "crítica" : cons;
  return "R" + (i + 1) + ": SI " + partes.join(" Y ") + " → prioridad " + nombreCons;
}

// Fuzzificación: grado de x en cada etiqueta de la variable
function fuzzificar(clave, x) {
  const v = VARIABLES[clave];
  const xr = Math.min(v.max, Math.max(v.min, x)); // recortar al dominio
  const grados = {};
  for (const et in v.etiquetas) {
    grados[et] = trapecio(xr, v.etiquetas[et]);
  }
  return grados;
}

// Inferencia completa. Devuelve Q y los pasos intermedios.
function inferir(s, f, p) {
  const grados = { S: fuzzificar("S", s), F: fuzzificar("F", f), P: fuzzificar("P", p) };

  // Activación de cada regla
  const activaciones = REGLAS.map(function (regla) {
    const ant = regla[0];
    let alfa = 1;
    for (const k in ant) {
      // OR entre etiquetas de la misma variable = suma acotada, min(1, suma).
      // Las etiquetas de cada variable suman 1 en todo el dominio, así que
      // "baja o media" vale lo mismo que "no alta" (1 − alta). Con el máximo,
      // en p = 37.5 "baja o media" valía sólo 0.5 y alejarse de un servicio
      // podía subir la prioridad.
      let grado = 0;
      for (const et of ant[k]) grado += grados[k][et];
      grado = Math.min(1, grado);
      // AND entre variables = mínimo
      alfa = Math.min(alfa, grado);
    }
    return alfa;
  });

  // Conjunto agregado sobre q = 0..100
  const agregado = [];
  for (let q = 0; q <= 100; q++) {
    let mu = 0;
    for (let i = 0; i < REGLAS.length; i++) {
      if (activaciones[i] > 0) {
        const cons = REGLAS[i][1];
        const recorte = Math.min(activaciones[i], trapecio(q, VARIABLES.Q.etiquetas[cons]));
        mu = Math.max(mu, recorte);
      }
    }
    agregado.push(mu);
  }

  // Centroide
  let numerador = 0;
  let denominador = 0;
  for (let q = 0; q <= 100; q++) {
    numerador += q * agregado[q];
    denominador += agregado[q];
  }
  // Política: si ninguna regla se activa, Q = 0
  const Q = denominador === 0 ? 0 : numerador / denominador;

  return { Q: Q, grados: grados, activaciones: activaciones, agregado: agregado, sinActivacion: denominador === 0 };
}

// Centroide de una sola etiqueta de salida.
// Sirve para saber el rango real de Q: el centroide nunca llega a 0 ni a 100;
// el mínimo posible es el centroide de "baja" y el máximo el de "crítica".
function centroideEtiqueta(etiqueta) {
  let numerador = 0;
  let denominador = 0;
  for (let q = 0; q <= 100; q++) {
    const mu = trapecio(q, VARIABLES.Q.etiquetas[etiqueta]);
    numerador += q * mu;
    denominador += mu;
  }
  return numerador / denominador;
}
