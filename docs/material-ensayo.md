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
- AND = mínimo, OR dentro de una variable = suma acotada min(1, Σμ) (“baja o media” = 1 − alta),
  implicación = mínimo (recorte),
  agregación = máximo, centroide discreto en q = 0, 1, …, 100.
- Nivel de prioridad = etiqueta de salida con mayor pertenencia en Q.

**Comparación de órdenes:** inversiones entre el orden por severidad y el del modelo;
τ de Kendall = 1 − 2 · inversiones / C(20, 2). Escenario A: 29 inversiones de 190 (τ = 0.69); B: 31 (τ = 0.67); C: 30 (τ = 0.68).

## 5. Pruebas

34 pruebas automáticas (`js/pruebas.js`), todas correctas. La captura `09-pruebas-automaticas.png` es anterior: mostraba 24.
Pruebas de sensibilidad con los escenarios:

| Escenario | Cambio | Resultado |
|---|---|---|
| A | Datos base | Top 5: 12 (88.2), 13 (87.8), 16 (87.3), 19 (81.4), 3 (65.7) |
| B | +30 % de flujo en 10, 12, 13, 14, 15 | 10: 33.1 → 46.4 · 14: 57.5 → 58.8 · 15: 49.2 → 52.5 · 12: 88.2 → 87.6 · 13: 87.8 → 87.1 |
| C | Hospital del nodo 0 al 4 | 1: 46.5 → 33.8 · 4: 27.3 → 32.1 |

Casos extremos ("Prueba tu caso"): (0, 0, 8 cuadras) → Q = 12.9; (10, 1000, 0) → Q = 88.6;
(9, 80, 6) → Q = 40.0, baja 11 lugares respecto a la severidad.

Pruebas con datos propios (CSV):
- `ejemplos/nodos.csv` + `ejemplos/calles.csv` (calles de 100 m, D = 800 m) dan **exactamente**
  la misma Q (comparación con ===) y el mismo orden que el escenario A: la generalización no cambia el modelo.
- Una calle con un nodo inexistente, una longitud negativa o una severidad no numérica se rechazan
  con su mensaje (captura `14-mis-datos-errores.png`, archivos en `ejemplos/errores/`).
- Triángulo 0–1 (1000 m), 0–2 (100 m), 2–1 (100 m): Dijkstra da d(1) = 200 m pasando por 2,
  mientras que BFS da 1 calle. Con pesos distintos Dijkstra y BFS ya no coinciden.
- Red desconectada (`ejemplos/lonlat/`): la calle C47 queda sin camino a un servicio, con p = 0,
  y la página lo avisa.

## 5 bis. Generalización a datos propios

- `construirGrafo(nodos, aristas)` arma la lista de adyacencia de cualquier red con w(e) = longitud_m;
  la cuadrícula es un caso particular (`construirCuadricula`, w = 1).
- Dijkstra necesita pesos no negativos: por eso se rechazan longitudes ≤ 0.
- Normalización lineal: s' = 10(s − mín)/(máx − mín), f' = 1000(f − mín)/(máx − mín), recortadas.
- Proximidad en metros: p = 100(1 − min(d, D)/D), D = 2000 m por defecto.
- Componentes conexas con BFS; las calles en una componente sin servicios tienen d = ∞ y p = 0.
- En la red de `ejemplos/lonlat/` (33 cruces, 48 calles, 2 componentes) hubo 34 inserciones al
  montículo y 4 entradas viejas descartadas: con pesos distintos sí aparecen, a diferencia de la cuadrícula.

## 6. Capturas

En `docs/capturas/`:
01 paso 1 · 02 escenario B (nota de calles 12 y 13) · 03 cálculo de la calle 16 con tabla de reglas ·
04 Dijkstra por distancias · 05 Dijkstra con cola de prioridad · 06 gráficas (escenario C) ·
07 mapa del escenario A · 08 Prueba tu caso · 09 pruebas automáticas · 10 vista en celular ·
11 carga del ejemplo CSV · 12 vista previa con escalas (lon/lat, severidad 1–5, veh/día) ·
13 mapa con datos propios · 14 mensajes de validación · 15 Dijkstra por rangos de metros.

## 7. En qué casos funciona y en cuáles no

**Funciona:** cualquier red vial dada como nodos y calles (CSV), con longitudes positivas, cualquier
número de servicios y cualquier escala de severidad y flujo (se normaliza linealmente); redes
desconectadas (con aviso); siempre se activa al menos una regla.

**No funciona bien:**
- Q sólo va de 12.9 a 88.6 (centroides de "baja" y "crítica"), no de 0 a 100.
- Q no es monótona: subir una entrada puede bajar Q. En la rejilla de “Prueba tu caso”:
  - más flujo puede bajarla hasta 5.4 puntos (severidad 7.5 a 2 cuadras: 77.0 con 500 veh/h y 71.6 con 650,
    de crítica a alta);
  - más severidad, hasta 3.0 puntos;
  - estar más cerca, hasta 3.0 puntos.

  Ejemplo con datos: calle 12 con severidad 8.7 y proximidad 100: Q = 88.6 con 500 veh/h, 87.0 con 650 y
  88.6 con 800.

  Causa: con Y = mínimo y agregación = máximo, cuando la regla más fuerte se debilita, otra más débil con
  otra salida mueve el centroide. Es propio del Mamdani clásico.

  Antes también pasaba por usar el máximo en “proximidad baja o media”: en p = 37.5 valía sólo 0.5 y
  alejarse de 4 a 5 cuadras subía Q de 25.6 a 30.2. Se corrigió con la suma acotada. Los casos en que
  alejarse sube Q bajaron de 1,446 a 331, y ningún valor de los escenarios A, B y C cambió.
- Con tres servicios ninguna calle queda a más de 3 cuadras (p ≥ 62.5): la etiqueta
  "proximidad baja" no se usa en los escenarios. Se podría normalizar con la distancia máxima real.
- Pesos iguales a 1: Dijkstra da lo mismo que BFS. Con longitudes reales sí hace falta Dijkstra.
- Datos sintéticos; funciones de pertenencia y reglas elegidas a criterio, no calibradas con expertos.
- Si dos casos empatan, se desempata por número de calle (o el caso nuevo va antes).
- Con datos propios: el lector no acepta comas dentro de comillas; la normalización lineal supone que
  la escala es lineal (no sirve igual para escalas logarítmicas); el costo no entra al modelo; el
  mapeo de lon/lat es una proyección simple (sirve para una ciudad, no para regiones muy grandes);
  B y C sólo se aplican a la cuadrícula.
