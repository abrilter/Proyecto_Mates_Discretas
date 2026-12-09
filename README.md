# Priorización de reparación de vialidades

Proyecto de Matemáticas Discretas (MCC, BUAP).
Alumna: Leslie Abril Gómez Mora · Profesora: Dra. Mireya Tovar Vidal

Página web que calcula una prioridad Q (escala de 0 a 100) para 20 calles dañadas de una
red vial de 5×5 cruces. Usa Dijkstra con varias fuentes para medir qué tan cerca está cada
calle de un servicio (hospital, escuela, centro) y un sistema difuso Mamdani con 15 reglas.

## Cómo abrirlo

**Opción 1 (la más fácil):** doble clic en `index.html`. No necesita internet ni instalar nada,
porque Bootstrap y Chart.js están guardados en la carpeta `lib/`.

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
├── docs/
│   ├── capturas/         capturas de pantalla de cada vista
│   ├── guion-video.md    guion para grabar el video
│   └── material-ensayo.md  datos y resultados para cada punto del ensayo
└── js/
    ├── datos.js      20 calles sintéticas y escenarios A, B, C
    ├── grafo.js      cuadrícula, cola de prioridad (montículo), Dijkstra y BFS
    ├── difuso.js     funciones de pertenencia, 15 reglas, inferencia y centroide
    ├── modelo.js     une todo: distancia -> proximidad -> prioridad; casos nuevos; inversiones
    ├── mapa.js       dibujo de la red en <canvas> (mapa, Dijkstra y diagramas de escenarios)
    ├── graficas.js   gráficas con Chart.js
    ├── pruebas.js    16 pruebas automáticas
    ├── app.js        escenarios, pestañas y eventos
    └── caso.js       vista "Prueba tu propio caso"
```

Los scripts se cargan en ese orden, porque cada archivo usa funciones de los anteriores.

## Cómo se usa

1. **Paso 1:** elige un escenario dando clic en una tarjeta (A, B o C; también con Tab y Enter)
   y presiona "Continuar". En el paso 2 puedes regresar con "Cambiar escenario".
2. **Paso 2:** usa las pestañas:
   - **Mapa y prioridades:** mapa de la red y orden de reparación. Clic en una calle (o en su
     número en la tabla) para ver su ficha.
   - **¿Cómo se calcula?:** los 4 pasos del sistema difuso para la calle elegida, la tabla de las
     15 reglas (3 × 3 × 3) y los casos en que el modelo no funciona bien.
   - **Dijkstra paso a paso:** dos vistas: *por distancias* (una cuadra por paso) y *orden real*
     (un cruce por paso, con el contenido de la cola de prioridad). Incluye los datos del grafo
     (grados, diámetro, complejidad, bosque de caminos mínimos).
   - **Gráficas:** prioridad de cada calle, lugares que sube o baja cada calle respecto a usar
     sólo la severidad (con inversiones y τ de Kendall), cambios entre escenarios y funciones
     de pertenencia.
3. **Prueba tu propio caso** (desde el paso 1): mueve severidad, flujo y distancia y mira la
   prioridad, el lugar que ocuparía y por qué el modelo la sube o la baja. Los casos se pueden
   guardar en una tabla.

## Pruebas

Las 16 pruebas automáticas se ejecutan al abrir la página. El resultado sale **al final de la
página** ("Pruebas automáticas del programa: 16 de 16 correctas", da clic para ver la lista)
y también en la consola del navegador (F12).

Revisan el grafo (25 nodos, 40 aristas, conexo, suma de grados = 2|E|, diámetro 8), Dijkstra
(igual a BFS y a la distancia Manhattan en los 625 pares, simetría, orden de extracción),
la fórmula de proximidad, que las reglas cubran las 27 combinaciones una sola vez, que el
centroide quede en [0, 100], y los resultados de los escenarios A, B y C.

## Resultados principales (escenario A)

Top 5: calles 12 (88.2), 13 (87.8), 16 (87.3), 19 (81.4) y 3 (65.7).

## Limitaciones

- Q nunca llega a 0 ni a 100: el rango real es de 12.9 a 88.6 (centroides de "baja" y "crítica").
- Q no siempre sube cuando sube una entrada (en el escenario B las calles 12 y 13 bajan un poco).
- Con tres servicios ninguna calle queda a más de 3 cuadras, así que la proximidad "baja" casi no se usa.
- Todas las calles pesan 1, por eso Dijkstra da lo mismo que BFS.
- Los datos son sintéticos y la red es una cuadrícula perfecta.
