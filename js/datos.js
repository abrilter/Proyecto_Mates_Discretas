// =====================================================
// datos.js
// Datos sintéticos de las 20 calles dañadas.
// Se generaron en Python con numpy.random.default_rng(2026)
// (ver src/red.py), para que ambos programas usen lo mismo.
// =====================================================

// Cada calle: id, cruce u, cruce v, severidad (0-10), flujo (veh/h), costo (unidades)
const CALLES_ORIGINALES = [
  { id: 1,  u: 0,  v: 1,  severidad: 5.3, flujo: 226, costo: 2 },
  { id: 2,  u: 1,  v: 2,  severidad: 4.3, flujo: 408, costo: 2 },
  { id: 3,  u: 1,  v: 6,  severidad: 6.6, flujo: 696, costo: 2 },
  { id: 4,  u: 3,  v: 4,  severidad: 0.1, flujo: 412, costo: 1 },
  { id: 5,  u: 5,  v: 6,  severidad: 4.5, flujo: 314, costo: 2 },
  { id: 6,  u: 5,  v: 10, severidad: 3.7, flujo: 78,  costo: 2 },
  { id: 7,  u: 6,  v: 7,  severidad: 2.0, flujo: 261, costo: 2 },
  { id: 8,  u: 6,  v: 11, severidad: 5.9, flujo: 105, costo: 3 },
  { id: 9,  u: 8,  v: 9,  severidad: 4.4, flujo: 701, costo: 2 },
  { id: 10, u: 9,  v: 14, severidad: 3.0, flujo: 428, costo: 3 },
  { id: 11, u: 10, v: 11, severidad: 2.1, flujo: 228, costo: 2 },
  { id: 12, u: 12, v: 17, severidad: 8.7, flujo: 540, costo: 1 },
  { id: 13, u: 13, v: 14, severidad: 8.0, flujo: 493, costo: 3 },
  { id: 14, u: 13, v: 18, severidad: 6.1, flujo: 473, costo: 3 },
  { id: 15, u: 16, v: 17, severidad: 3.5, flujo: 580, costo: 2 },
  { id: 16, u: 16, v: 21, severidad: 9.5, flujo: 627, costo: 3 },
  { id: 17, u: 17, v: 18, severidad: 5.6, flujo: 189, costo: 2 },
  { id: 18, u: 18, v: 23, severidad: 4.3, flujo: 155, costo: 3 },
  { id: 19, u: 20, v: 21, severidad: 9.0, flujo: 731, costo: 1 },
  { id: 20, u: 22, v: 23, severidad: 3.2, flujo: 973, costo: 1 }
];

// Servicios esenciales (número de nodo)
const SERVICIOS_BASE = { H: 0, E: 12, C: 24 };   // hospital, escuela, centro

// Calles a las que se les sube el flujo en el escenario B
// (las 5 con flujo más cercano a 500)
const CALLES_ESCENARIO_B = [13, 14, 12, 10, 15];

// Devuelve una copia de los datos según el escenario elegido
function crearEscenario(escenario) {
  const calles = CALLES_ORIGINALES.map(function (c) {
    const copia = { ...c };
    if (escenario === "B" && CALLES_ESCENARIO_B.includes(c.id)) {
      copia.flujo = Math.min(1000, Math.round(c.flujo * 1.3));
    }
    return copia;
  });

  const servicios = { ...SERVICIOS_BASE };
  if (escenario === "C") {
    servicios.H = 4; // el hospital se mueve al nodo 4
  }

  return { calles: calles, servicios: servicios };
}
