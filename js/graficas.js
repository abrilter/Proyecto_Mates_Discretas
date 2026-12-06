// =====================================================
// graficas.js
// Gráficas hechas con Chart.js
// =====================================================

// Aquí se guardan las gráficas para poder borrarlas antes de redibujar
const graficas = {};

function crearGrafica(id, config) {
  if (graficas[id]) graficas[id].destroy();
  graficas[id] = new Chart(document.getElementById(id), config);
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
          label: "Prioridad Q = " + Q.toFixed(1),
          data: qs.map(function (q) { return Math.round(Q) === q ? 1 : null; }),
          borderColor: "black",
          backgroundColor: "black",
          pointRadius: 6,
          pointStyle: "triangle",
          showLine: false
        }
      ]
    },
    options: {
      animation: false,
      scales: {
        x: { title: { display: true, text: "prioridad (0 a 100)" }, ticks: { maxTicksLimit: 6 } },
        y: { min: 0, max: 1.05, ticks: { maxTicksLimit: 3 } }
      },
      plugins: { legend: { labels: { boxWidth: 12 } } }
    }
  });
}

// Barras con la Q de cada calle
function graficarQ(estado) {
  const ranking = estado.ranking;
  crearGrafica("graficaQ", {
    type: "bar",
    data: {
      labels: ranking.map(function (c) { return "Calle " + c.id; }),
      datasets: [{
        label: "Prioridad Q",
        data: ranking.map(function (c) { return c.Q.toFixed(1); }),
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

// Lugar con sólo severidad contra lugar con el modelo
function graficarRanking(estado) {
  const calles = [...estado.calles].sort(function (a, b) { return a.id - b.id; });
  crearGrafica("graficaRanking", {
    type: "bar",
    data: {
      labels: calles.map(function (c) { return c.id; }),
      datasets: [
        { label: "Sólo severidad", data: calles.map(function (c) { return c.lugarBase; }), backgroundColor: "rgba(201, 203, 207, 0.9)" },
        { label: "Modelo difuso", data: calles.map(function (c) { return c.lugar; }), backgroundColor: "rgba(54, 162, 235, 0.8)" }
      ]
    },
    options: {
      animation: false,
      scales: {
        x: { title: { display: true, text: "calle" } },
        y: { reverse: true, min: 0, max: 20, title: { display: true, text: "lugar (1 = más urgente)" } }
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
    if (Math.abs(qB - c.Q) > 0.01) { etiquetas.push("B: calle " + c.id); valores.push((qB - c.Q).toFixed(1)); }
    if (Math.abs(qC - c.Q) > 0.01) { etiquetas.push("C: calle " + c.id); valores.push((qC - c.Q).toFixed(1)); }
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
      scales: { x: { title: { display: true, text: "azul = sube, rosa = baja" } } }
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
