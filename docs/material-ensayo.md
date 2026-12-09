# Material para el ensayo

Datos, resultados y referencias al código para cada punto que pide la actividad.
No es el ensayo: es la información de apoyo para redactarlo.

## 1. Planeación

- Historial de commits en GitHub (sirve como bitácora de las etapas): modelo base →
  iconos e interfaz → wizard de escenarios → "Prueba tu caso" → textos → revisión y mejoras.
- Etapas sugeridas para describir: definición del problema, modelado como grafo, diseño del
  sistema difuso, implementación, pruebas, interfaz y documentación.

## 2. Justificación del lenguaje

- HTML, CSS y JavaScript sin frameworks: se abre con doble clic en cualquier computadora,
  sin instalar nada (Bootstrap y Chart.js están en `lib/`).
- `<canvas>` permite dibujar el grafo y animar Dijkstra paso a paso.
- Toda la lógica (grafo, montículo, Dijkstra, inferencia difusa) está escrita a mano en
  `js/grafo.js` y `js/difuso.js`; las librerías sólo dan estilo y gráficas.

## 3. Justificación del problema

- El presupuesto de mantenimiento vial no alcanza para reparar todo a la vez: hay que ordenar.
- Usar sólo la severidad ignora el tráfico y la cercanía a servicios esenciales.
- Los criterios son vagos ("daño grave", "mucho tráfico"), por eso se usa lógica difusa.

## 4. Análisis y diseño del algoritmo

**Grafo.** G = (V, E, w), |V| = 25, |E| = 40, w(e) = 1. Grados: 4 de grado 2, 12 de grado 3 y
9 de grado 4; suma = 80 = 2|E|. Diámetro 8. Distancia = |Δfila| + |Δcolumna|.

**Dijkstra con varias fuentes** (`js/grafo.js`). Equivale a un supernodo unido a H, E y C con
peso 0. Montículo binario mínimo con inserción y extracción en O(log n). Complejidad
O((V + E) log V). En los tres escenarios hay 25 inserciones y 25 extracciones. Los
predecesores forman un bosque de 3 árboles de caminos mínimos con 22 aristas.

**Distancia de una calle:** d(e) = mín(dist(u), dist(v)).
**Proximidad:** p = 100 · (1 − mín(d, 8) / 8).

**Sistema Mamdani** (`js/difuso.js`):
- Severidad [0, 10]: baja (0,0,2,5), media (2,5,8), alta (5,8,10,10).
- Flujo [0, 1000]: bajo (0,0,200,500), medio (200,500,800), alto (500,800,1000,1000).
- Proximidad [0, 100]: baja (0,0,25,50), media (25,50,75), alta (50,75,100,100).
- Prioridad [0, 100]: baja (0,0,15,35), media (20,40,60), alta (45,65,85), crítica (70,85,100,100).
- 15 reglas que forman una partición de las 3³ = 27 combinaciones.
- AND = mínimo, OR dentro de una variable = máximo, implicación = mínimo (recorte),
  agregación = máximo, centroide discreto en q = 0, 1, …, 100.
- Nivel de prioridad = etiqueta de salida con mayor pertenencia en Q.

**Comparación de órdenes:** inversiones entre el orden por severidad y el del modelo;
τ de Kendall = 1 − 2 · inversiones / C(20, 2). Escenario A: 29 inversiones de 190 (τ = 0.69); B: 31 (τ = 0.67); C: 30 (τ = 0.68).

## 5. Pruebas

16 pruebas automáticas (`js/pruebas.js`), todas correctas (captura `09-pruebas-automaticas.png`).
Pruebas de sensibilidad con los escenarios:

| Escenario | Cambio | Resultado |
|---|---|---|
| A | Datos base | Top 5: 12 (88.2), 13 (87.8), 16 (87.3), 19 (81.4), 3 (65.7) |
| B | +30 % de flujo en 10, 12, 13, 14, 15 | 10: 33.1 → 46.4 · 14: 57.5 → 58.8 · 15: 49.2 → 52.5 · 12: 88.2 → 87.6 · 13: 87.8 → 87.1 |
| C | Hospital del nodo 0 al 4 | 1: 46.5 → 33.8 · 4: 27.3 → 32.1 |

Casos extremos ("Prueba tu caso"): (0, 0, 8 cuadras) → Q = 12.9; (10, 1000, 0) → Q = 88.6;
(9, 80, 6) → Q = 40.0, baja 11 lugares respecto a la severidad.

## 6. Capturas

En `docs/capturas/`:
01 paso 1 · 02 escenario B (nota de calles 12 y 13) · 03 cálculo de la calle 16 con tabla de reglas ·
04 Dijkstra por distancias · 05 Dijkstra con cola de prioridad · 06 gráficas (escenario C) ·
07 mapa del escenario A · 08 Prueba tu caso · 09 pruebas automáticas · 10 vista en celular.

## 7. En qué casos funciona y en cuáles no

**Funciona:** cualquier red en forma de cuadrícula, cualquier número de servicios, cualquier
valor de severidad (0–10), flujo (0–1000) y distancia; siempre se activa al menos una regla.

**No funciona bien:**
- Q sólo va de 12.9 a 88.6 (centroides de "baja" y "crítica"), no de 0 a 100.
- Q no es monótona: subir una entrada puede bajar Q (hasta ~2 puntos). Ejemplo: calle 12 con
  daño 8.7 y proximidad 100: Q = 88.6 con 500 veh/h, 87.0 con 650 y 88.6 con 800.
  Causa: en la transición medio/alto ninguna etiqueta vale 1 y la regla crítica se recorta más abajo.
- Con tres servicios ninguna calle queda a más de 3 cuadras (p ≥ 62.5): la etiqueta
  "proximidad baja" no se usa en los escenarios. Se podría normalizar con la distancia máxima real.
- Pesos iguales a 1: Dijkstra da lo mismo que BFS. Con longitudes reales sí hace falta Dijkstra.
- Datos sintéticos; funciones de pertenencia y reglas elegidas a criterio, no calibradas con expertos.
- Si dos casos empatan, se desempata por número de calle (o el caso nuevo va antes).
