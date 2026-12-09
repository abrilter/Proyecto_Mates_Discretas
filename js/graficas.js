// =====================================================
// graficas.js
// Gráficas hechas con Chart.js
// =====================================================

// Aquí se guardan las gráficas ya creadas
const graficas = {};

// Crea la gráfica la primera vez; después sólo le cambia los datos
// (así no se destruye y se vuelve a crear cada vez que se mueve un control)
function crearGrafica(id, config) {
  const g = graficas[id];
  if (g) {
    g.data = config.data;
    g.options = config.options;
    g.update();
    return;
  }
  graficas[id] = new Chart(document.getElementById(id), config);
}

// redondea a un decimal, pero deja el valor como número
function unDecimal(x) {
  return Math.round(x * 10) / 10;
}

// Conjunto agregado y centroide (sirve para una calle o para un caso)
function graficarSalida(id, inferencia, Q) {
  const qs = [];
  for (let q = 0; q <= 100; q++) qs.push(q);

  crearGrafica(id, {
    type: "line",
    data: {
      labels: qs,
      datasets: [
        {
          label: "Reglas juntas",
          data: inferencia.agregado,
          borderColor: "rgba(255, 99, 132, 1)",
          backgroundColor: "rgba(255, 99, 132, 0.3)",
          fill: true,
          pointRadius: 0
        },
        {
          // línea vertical en el centroide
          type: "bar",
          label: "Centroide Q = " + Q.toFixed(1),
          data: qs.map(function (q) { return Math.round(Q) === q ? 1.05 : null; }),
          backgroundColor: "black",
          barThickness: 2
        }
      ]
    },
    options: {
      animation: false,
      scales: {
        x: { offset: false, title: { display: true, text: "prioridad Q" }, ticks: { maxTicksLimit: 6 } },
        y: { min: 0, max: 1.05, title: { display: true, text: "pertenencia" }, ticks: { maxTicksLimit: 3 } }
      },
      plugins: { legend: { labels: { boxWidth: 12 } } }
    }
  });
}

// Máximo de calles que caben en una gráfica de barras sin que se encimen
const MAX_BARRAS = 30;

// Barras con la Q de cada calle (si son muchas, sólo las más urgentes)
function graficarQ(esc) {
  const ranking = esc.ranking.slice(0, MAX_BARRAS);
  crearGrafica("graficaQ", {
    type: "bar",
    data: {
      labels: ranking.map(function (c) { return "Calle " + c.id; }),
      datasets: [{
        label: "Prioridad Q",
        data: ranking.map(function (c) { return unDecimal(c.Q); }),
        backgroundColor: ranking.map(function (c) { return colorPrioridad(c.Q); }),
        borderColor: "#666",
        borderWidth: 1
      }]
    },
    options: {
      indexAxis: "y",
      animation: false,
      scales: { x: { min: 0, max: 100 } },
      plugins: { legend: { display: false } }
    }
  });
}

// Cuántos lugares sube o baja cada calle con el modelo, comparado con usar sólo la severidad
// (si son muchas, sólo las más urgentes)
function graficarLugares(esc) {
  const calles = esc.ranking.slice(0, MAX_BARRAS).sort(function (a, b) { return compararIds(a.id, b.id); });
  const cambios = calles.map(function (c) { return c.lugarBase - c.lugar; }); // positivo = sube
  crearGrafica("graficaRanking", {
    type: "bar",
    data: {
      labels: calles.map(function (c) { return c.id; }),
      datasets: [{
        label: "Lugares que sube (+) o baja (−)",
        data: cambios,
        backgroundColor: cambios.map(function (v) { return v >= 0 ? "rgba(54, 162, 235, 0.8)" : "rgba(255, 99, 132, 0.9)"; })
      }]
    },
    options: {
      animation: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { title: { display: true, text: "calle" } },
        y: { title: { display: true, text: "azul = sube · rosa = baja" }, ticks: { stepSize: 2 } }
      }
    }
  });
}

// Diferencia de Q de los escenarios B y C contra A
function graficarEscenarios(A, B, C) {
  const etiquetas = [];
  const valores = [];
  for (const c of A.calles) {
    const qB = B.calles.find(function (x) { return x.id === c.id; }).Q;
    const qC = C.calles.find(function (x) { return x.id === c.id; }).Q;
    if (Math.abs(qB - c.Q) > 0.01) { etiquetas.push("B: calle " + c.id); valores.push(unDecimal(qB - c.Q)); }
    if (Math.abs(qC - c.Q) > 0.01) { etiquetas.push("C: calle " + c.id); valores.push(unDecimal(qC - c.Q)); }
  }

  crearGrafica("graficaEscenarios", {
    type: "bar",
    data: {
      labels: etiquetas,
      datasets: [{
        label: "Cambio de Q",
        data: valores,
        backgroundColor: valores.map(function (v) { return v > 0 ? "rgba(54, 162, 235, 0.8)" : "rgba(255, 99, 132, 0.9)"; })
      }]
    },
    options: {
      indexAxis: "y",
      animation: false,
      plugins: { legend: { display: false } },
      scales: { x: { title: { display: true, text: "azul = sube · rosa = baja" } } }
    }
  });
}

// Funciones de pertenencia de una variable
function graficarFunciones(clave) {
  const v = VARIABLES[clave];
  const xs = [];
  for (let i = 0; i <= 100; i++) xs.push(v.min + (v.max - v.min) * i / 100);
  const colores = ["rgba(54, 162, 235, 1)", "#fd7e14", "rgba(255, 99, 132, 1)", "#6f42c1"];

  crearGrafica("graficaFunciones", {
    type: "line",
    data: {
      labels: xs.map(function (x) { return Math.round(x); }),
      datasets: Object.keys(v.etiquetas).map(function (et, i) {
        return {
          label: et === "critica" ? "crítica" : et,
          data: xs.map(function (x) { return trapecio(x, v.etiquetas[et]); }),
          borderColor: colores[i],
          pointRadius: 0
        };
      })
    },
    options: {
      animation: false,
      scales: {
        x: { title: { display: true, text: v.nombre }, ticks: { maxTicksLimit: 6 } },
        y: { min: 0, max: 1.05 }
      }
    }
  });
}
