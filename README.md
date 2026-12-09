# Priorización de reparación de vialidades

Proyecto de Matemáticas Discretas (MCC, BUAP).
Alumna: Leslie Abril Gómez Mora · Profesora: Dra. Mireya Tovar Vidal

Página web que calcula una prioridad Q (escala de 0 a 100) para las calles dañadas de una red
vial. Usa Dijkstra con varias fuentes para medir qué tan cerca está cada calle de un servicio
(hospital, escuela, centro) y un sistema difuso Mamdani con 15 reglas. Trae una red de ejemplo
de 5×5 cruces con 20 calles dañadas (escenarios A, B y C) y permite **cargar una red propia**
desde dos archivos CSV.

## Cómo abrirlo

**Opción 1 (la más fácil):** doble clic en `index.html`. No necesita internet, servidor ni
instalar nada, porque Bootstrap y Chart.js están guardados en la carpeta `lib/`. Los CSV
propios también se leen sin servidor (con `FileReader`).

**Opción 2 (VS Code):**
1. Abre la carpeta en VS Code (`Archivo > Abrir carpeta`).
2. Instala la extensión **Live Server** (de Ritwick Dey).
3. Da clic derecho en `index.html` y luego en **Open with Live Server**.

**Opción 3 (en línea, con GitHub Pages):** en el repositorio de GitHub entra a
`Settings > Pages`, elige la rama `main` y la carpeta `/ (root)` y guarda. En unos minutos la
página queda en `https://abrilter.github.io/Proyecto_Mates_Discretas/`.

## Estructura

```
Proyecto_Mates_Discretas/
├── index.html        página principal (Bootstrap)
├── css/estilos.css   estilos propios
├── lib/              Bootstrap 5.3.3 y Chart.js 4.4.1 (copias locales)
├── ejemplos/
│   ├── nodos.csv, calles.csv   la red de 5×5 en formato CSV (da lo mismo que el escenario A)
│   ├── ejemplo.js              copia de esos dos CSV (la usan las pruebas y el botón de ejemplo)
│   ├── lonlat/                 red inventada con longitud/latitud, severidad 1–5, flujo en veh/día
│   │                           y una parte desconectada
│   └── errores/                archivos con errores a propósito, para ver los mensajes
├── docs/
│   ├── capturas/         capturas de pantalla de cada vista
│   ├── guion-video.md    guion para grabar el video
│   └── material-ensayo.md  datos y resultados para cada punto del ensayo
└── js/
    ├── datos.js           20 calles sintéticas y escenarios A, B, C
    ├── grafo.js           construirGrafo / construirCuadricula, montículo, Dijkstra y BFS
    ├── difuso.js          funciones de pertenencia, 15 reglas, inferencia y centroide
    ├── csv.js             lectura y validación de los CSV propios
    ├── modelo.js          distancia -> proximidad -> prioridad; normalización; casos nuevos; inversiones
    ├── mapa.js            dibujo de la red en <canvas> (mapa, Dijkstra y diagramas de escenarios)
    ├── graficas.js        gráficas con Chart.js
    ├── pruebas.js         34 pruebas automáticas
    ├── app.js             escenarios, pestañas y eventos
    ├── caso.js            vista "Prueba tu propio caso"
    └── datos-propios.js   vista "Usar mis propios datos"
```

Los scripts se cargan en el orden de `index.html`, porque cada archivo usa funciones de los anteriores.

## Cómo se usa

1. **Paso 1:** elige un escenario dando clic en una tarjeta (A, B o C; también con Tab y Enter)
   y presiona "Continuar". En el paso 2 puedes regresar con "Cambiar escenario".
2. **Paso 2:** usa las pestañas:
   - **Mapa y prioridades:** mapa de la red y orden de reparación. Clic en una calle (o en su
     número en la tabla) para ver su ficha.
   - **¿Cómo se calcula?:** los 4 pasos del sistema difuso para la calle elegida, la tabla de las
     15 reglas (3 × 3 × 3) y los casos en que el modelo no funciona bien.
   - **Dijkstra paso a paso:** dos vistas: *por distancias* (una cuadra por paso, o un rango de
     metros con datos propios) y *orden real* (un cruce por paso, con el contenido de la cola de
     prioridad). Incluye los datos del grafo (grados, componentes, complejidad, bosque de caminos mínimos).
   - **Gráficas:** prioridad de cada calle, lugares que sube o baja cada calle respecto a usar
     sólo la severidad (con inversiones y τ de Kendall), cambios entre escenarios y funciones
     de pertenencia.
3. **Prueba tu propio caso** (desde el paso 1): mueve severidad, flujo y distancia y mira la
   prioridad, el lugar que ocuparía y por qué el modelo la sube o la baja.
4. **Usar mis propios datos** (desde el paso 1): ver la sección siguiente.

## Usar mis propios datos (CSV)

Se necesitan dos archivos CSV con encabezado. Las columnas pueden ir en cualquier orden y el
separador puede ser coma o punto y coma (como los exporta Excel en español).

### nodos.csv: `id, x, y, servicio`

| Columna | Qué es |
|---|---|
| `id` | identificador del cruce (número o texto, sin `< > " ' &`) |
| `x`, `y` | coordenadas: metros, o longitud y latitud. `y` crece hacia el norte |
| `servicio` | vacío, `hospital`, `escuela` o `centro` (puede haber varios de cada uno) |

### calles.csv: `id, u, v, longitud_m, severidad, flujo, costo`

| Columna | Qué es |
|---|---|
| `id` | identificador de la calle |
| `u`, `v` | ids de los dos cruces que une (deben existir en nodos.csv) |
| `longitud_m` | longitud en metros, mayor que 0; es el peso w(e) para Dijkstra |
| `severidad` | daño en la escala que tengas (por ejemplo 1–5). **Vacía = calle en buen estado**: sólo sirve para calcular distancias y no se prioriza |
| `flujo` | tráfico en la unidad que tengas (por ejemplo veh/día). Obligatorio si hay severidad |
| `costo` | opcional; se muestra en la ficha pero no entra al modelo |

### Ejemplo (las primeras líneas de `ejemplos/`)

```
id,x,y,servicio            id,u,v,longitud_m,severidad,flujo,costo
0,0,400,hospital           1,0,1,100,5.3,226,2
1,100,400,                 2,1,2,100,4.3,408,2
2,200,400,                 ...
...                        21,0,5,100,,,
12,200,200,escuela
```

### Normalización y proximidad

Antes de evaluar se indica la escala original y se convierte con un mapeo lineal
(lo que queda fuera de la escala se recorta):

- severidad: `s' = 10 · (s − mín) / (máx − mín)` → 0–10 (se redondea a 2 decimales)
- flujo: `f' = 1000 · (f − mín) / (máx − mín)` → 0–1000 (se redondea a 1 decimal)
- proximidad: `p = 100 · (1 − min(d, D) / D)`, con `d` en metros (Dijkstra) y `D = 2000 m` por defecto (editable)

El botón "Usar el mínimo y el máximo de mis datos" llena las escalas con los valores de las calles
dañadas. La vista previa muestra cada valor original y su conversión.

El botón **"Cargar el ejemplo 5 × 5"** carga `ejemplos/nodos.csv` y `ejemplos/calles.csv` y pone
`D = 800 m` (8 cuadras × 100 m): así el resultado es exactamente igual al del escenario A.

### Validación

Si algo está mal, la página dice qué archivo, qué línea y qué pasa, y no deja continuar:
columnas faltantes, valores no numéricos, ids vacíos o repetidos, calles con `u` o `v` que no
existen, `u = v`, longitudes ≤ 0, servicios desconocidos, ningún servicio o ninguna calle dañada.
Son **avisos** (sí deja continuar) las líneas vacías, los valores fuera de la escala y una red
**no conexa**: en ese caso dice qué calles dañadas no tienen camino a ningún servicio; esas
calles se evalúan con proximidad 0.

Limitaciones del lector: no acepta comas dentro de comillas (`"Calle 5, Centro"`) y los archivos
deben estar en UTF-8. Los escenarios B y C sólo se aplican a la red de 5 × 5.

## Pruebas

Las 34 pruebas automáticas se ejecutan al abrir la página. El resultado sale **al final de la
introducción** ("Pruebas automáticas del programa: 34 de 34 correctas", da clic para ver la lista)
y también en la consola del navegador (F12).

Revisan:
- **El grafo:** 25 nodos, 40 aristas, conexo, grados por tipo de cruce (esquinas, orillas, interior) y diámetro 8.
- **Dijkstra:** igual a BFS y a la distancia Manhattan en los 625 pares, simetría y orden de extracción.
  También que con pesos distintos sí elige el camino más corto en metros, y que con varias fuentes cada
  cruce toma la más cercana y un cruce suelto queda en ∞.
- **El sistema difuso:**
  - la proximidad y los bordes de las funciones de pertenencia;
  - que las reglas cubran las 27 combinaciones una sola vez;
  - que “baja o media” valga 1 − alta, y que alejarse de un servicio ya no suba Q en el caso que fallaba;
  - el rango real de Q y los cortes entre niveles.
- **Los escenarios:**
  - A: valores de referencia de las calles 12, 19 y 4, y el top 5;
  - B: las calles elegidas se recalculan aparte, y se revisan su flujo y sus valores;
  - C: las distancias se comparan con la distancia Manhattan, y se revisan los valores de las calles 1 y 4;
  - “Prueba tu caso”: empates y lugar 21.
- **Los datos propios:**
  - **los CSV de ejemplo dan exactamente la misma Q y el mismo orden que el escenario A**;
  - se rechazan una calle con un nodo inexistente, una longitud negativa, un valor no numérico,
    `Infinity` o `0x10`, una fila con más valores que columnas (coma decimal) y dos ids iguales (1 y 01);
  - el lector acepta columnas desordenadas, punto y coma, saltos de Windows y BOM;
  - una red desconectada se marca bien;
  - la normalización lineal es correcta.

## Resultados principales (escenario A)

Top 5: calles 12 (88.2), 13 (87.8), 16 (87.3), 19 (81.4) y 3 (65.7).

## Limitaciones

- Q nunca llega a 0 ni a 100: el rango real es de 12.9 a 88.6 (centroides de "baja" y "crítica").
- Q no siempre sube cuando sube una entrada. Es propio del Mamdani clásico (Y = mínimo, agregación = máximo,
  centroide). En “Prueba tu caso”:
  - más flujo puede bajar Q hasta 5.4 puntos (severidad 7.5 a 2 cuadras: 77.0 con 500 veh/h y 71.6 con 650);
  - más severidad o estar más cerca, hasta 3 puntos.

  En el escenario B, las calles 12 y 13 bajan un poco.
- En la red de 5×5 ninguna calle queda a más de 3 cuadras, así que la proximidad "baja" casi no se usa.
- En la red de 5×5 todas las calles pesan 1, por eso Dijkstra da lo mismo que BFS (con datos propios no).
- Los datos de los escenarios son sintéticos y la red es una cuadrícula perfecta.
