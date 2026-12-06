# Priorización de reparación de vialidades

Proyecto de Matemáticas Discretas (MCC, BUAP).
Alumna: Leslie Abril Gómez Mora · Profesora: Dra. Mireya Tovar Vidal

Página web que calcula una prioridad Q (de 0 a 100) para 20 calles dañadas de una
red vial de 5×5 cruces. Usa Dijkstra para medir qué tan cerca está cada calle de un
servicio (hospital, escuela, centro) y un sistema difuso Mamdani con 15 reglas.

## Cómo abrirlo en VS Code

1. Descomprime la carpeta y ábrela en VS Code (`Archivo > Abrir carpeta`).
2. Instala la extensión **Live Server** (de Ritwick Dey).
3. Da clic derecho en `index.html` y luego en **Open with Live Server**.

También funciona con doble clic en `index.html`. No necesita internet, porque las
librerías están guardadas en la carpeta `lib/`.

## Estructura

```
vialidades-web/
├── index.html        página principal (Bootstrap)
├── css/estilos.css   estilos propios
├── lib/              Bootstrap 5.3.3 y Chart.js 4.4.1 (copias locales)
└── js/
    ├── datos.js      20 calles sintéticas y escenarios A, B, C
    ├── grafo.js      cuadrícula, cola de prioridad (montículo), Dijkstra y BFS
    ├── difuso.js     funciones de pertenencia, 15 reglas, inferencia y centroide
    ├── modelo.js     une todo: distancia -> proximidad -> prioridad; evalúa casos nuevos
    ├── mapa.js       dibujo de la red en <canvas> (mapa, Dijkstra y diagramas de escenarios)
    ├── graficas.js   gráficas con Chart.js
    ├── pruebas.js    10 pruebas automáticas (salen en la consola, F12)
    └── app.js        escenarios, pestañas y eventos
```

Los scripts se cargan en ese orden, porque cada archivo usa funciones de los anteriores.

## Cómo se usa

1. Paso 1: elige un escenario dando clic en una tarjeta (A, B o C) y presiona "Continuar".
   En el paso 2 puedes regresar con el botón "Cambiar escenario".
2. Usa las pestañas:
   - **Mapa y prioridades:** mapa de la red y orden de reparación. Clic en una calle para ver su ficha.
   - **¿Cómo se calcula?:** los 4 pasos del sistema difuso para la calle elegida.
   - **Dijkstra paso a paso:** botones Anterior / Siguiente; en cada paso se avanza una cuadra desde H, E y C.
   - **Prueba tu caso:** escribe daño, tráfico y distancia de una calle y mira su prioridad, el lugar que ocuparía
     y si el modelo la sube o la baja respecto a usar sólo la severidad. Los casos se pueden guardar en una tabla.
   - **Gráficas:** prioridad de cada calle, comparación con la severidad, cambios entre escenarios y funciones de pertenencia.

## Resultados principales (escenario A)

Top 5: calles 12 (88.2), 13 (87.8), 16 (87.3), 19 (81.4) y 3 (65.7).
Los valores son iguales a los de la implementación en Python.
