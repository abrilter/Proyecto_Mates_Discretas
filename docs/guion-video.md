# Guion para el video (5 a 6 minutos)

Sugerencia: grabar la pantalla con OBS o con la Barra de juegos de Windows (Win + Alt + R),
con la página abierta en pantalla completa y el zoom del navegador al 100 %.

| Tiempo | Qué mostrar | Qué decir |
|---|---|---|
| 0:00 – 0:30 | Paso 1 (tarjetas A, B, C) | El problema: hay 20 calles dañadas y no se pueden reparar todas a la vez. ¿Cuál va primero? Se combinan daño, tráfico y cercanía a servicios. |
| 0:30 – 1:15 | Escenario A → Mapa y prioridades. Clic en la calle 12 y en una calle amarilla | La red es un grafo de 25 cruces y 40 calles. El color es la prioridad Q. La ficha muestra el lugar en el orden y el lugar que tendría con sólo la severidad. |
| 1:15 – 2:15 | Dijkstra paso a paso → "Orden real (cola de prioridad)": avanzar 5 o 6 pasos | Dijkstra con varias fuentes (H, E y C a distancia 0). En cada paso sale de la cola el cruce con menor distancia; los naranjas están en la cola. Las líneas azules forman el bosque de caminos mínimos. Mencionar el recuadro de datos del grafo (lema del apretón de manos, complejidad). |
| 2:15 – 3:15 | ¿Cómo se calcula? con la calle 16; abrir la tabla de reglas | Fuzzificación (grados de pertenencia), reglas que se activan (mínimo), agregación (máximo) y centroide. 27 = 3³ combinaciones, cada una cubierta por exactamente una regla. |
| 3:15 – 3:50 | Cambiar al escenario B; leer la nota azul | Más tráfico sube la prioridad de las calles 10, 14 y 15, pero la 12 y la 13 bajan un poco: es una limitación del centroide. |
| 3:50 – 4:20 | Gráficas: lugares que sube/baja e inversiones | En el escenario A el modelo cambia el orden de 29 de 190 pares de calles respecto a usar sólo la severidad (τ de Kendall = 0.69). |
| 4:20 – 4:50 | Prueba tu caso: ejemplo "Daño grave en calle sin tráfico" | Un daño grave con poco tráfico y lejos de servicios baja 11 lugares. |
| 4:50 – 5:40 | Paso 1 → "Usar mis propios datos": primero "Cargar el ejemplo 5 × 5" y luego los archivos de `ejemplos/lonlat/` (severidad 1–5, flujo en veh/día, botón de mínimo y máximo) | La página acepta cualquier red en CSV. El ejemplo da exactamente lo mismo que el escenario A. Con longitudes reales, Dijkstra avanza por metros y ya no es igual a BFS. Mostrar el aviso de la calle sin camino y, con `ejemplos/errores/`, los mensajes de validación. |
| 5:40 – 5:50 | Abrir "Pruebas automáticas" al final de la introducción | 34 de 34 pruebas correctas. |
