// =====================================================
// csv.js
// Lee los dos CSV de una red propia y revisa que estén bien.
//   nodos.csv:  id, x, y, servicio
//   calles.csv: id, u, v, longitud_m, severidad, flujo, costo
// Se leen a mano: se separa por líneas y por comas (o punto y coma).
// Limitación: no acepta comas dentro de comillas ("Calle 5, Centro").
// =====================================================

const COLUMNAS_NODOS = ["id", "x", "y", "servicio"];
const COLUMNAS_CALLES = ["id", "u", "v", "longitud_m", "severidad", "flujo", "costo"];
const TIPOS_SERVICIO = { hospital: "H", escuela: "E", centro: "C" };
const MAX_MENSAJES = 15; // para no llenar la página si el archivo trae muchos errores
const CARACTERES_PROHIBIDOS = /[<>"'&]/; // en los ids romperían la página (se muestran como HTML)

// Convierte el texto de un CSV en encabezados y filas.
// Cada fila guarda su número de línea para poder avisar dónde está el error.
function leerCSV(texto) {
  const lineas = texto.replace(/^﻿/, "").split(/\r?\n/); // quita el BOM y acepta saltos de Windows
  let primera = 0;
  while (primera < lineas.length && lineas[primera].trim() === "") primera++;
  if (primera === lineas.length) return { encabezados: [], filas: [], vacias: [], separador: "," };

  // separador: coma, o punto y coma si el encabezado no tiene comas (Excel en español)
  const separador = lineas[primera].includes(",") || !lineas[primera].includes(";") ? "," : ";";
  const limpiar = function (t) { return t.trim().replace(/^"(.*)"$/, "$1").trim(); };
  const encabezados = lineas[primera].split(separador).map(function (t) { return limpiar(t).toLowerCase(); });

  // las líneas vacías al final no cuentan; las de en medio se avisan
  let ultima = lineas.length - 1;
  while (ultima > primera && lineas[ultima].trim() === "") ultima--;

  const filas = [];
  const vacias = [];
  for (let i = primera + 1; i <= ultima; i++) {
    const partes = lineas[i].split(separador).map(limpiar);
    if (partes.every(function (p) { return p === ""; })) {
      vacias.push(i + 1);
      continue;
    }
    const valores = {};
    encabezados.forEach(function (col, j) { valores[col] = partes[j] === undefined ? "" : partes[j]; });
    filas.push({ linea: i + 1, valores: valores, campos: partes.length });
  }
  return { encabezados: encabezados, filas: filas, vacias: vacias, separador: separador };
}

// "12.5" -> 12.5 ; "" -> null ; "12a" -> NaN
// Sólo se aceptan números decimales con punto (no "Infinity", "1e3" ni "0x10")
function leerNumero(texto) {
  if (texto === "") return null;
  const limpio = texto.replace(/\s/g, "");
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(limpio)) return NaN;
  return Number(limpio);
}

// Aviso de una fila con más valores que columnas (casi siempre es una coma decimal)
function textoDeMas(fila, columnas) {
  return "tiene " + fila.campos + " valores pero el encabezado tiene " + columnas + " columnas. " +
    "Si usaste coma decimal (5,3), cámbiala por punto (5.3) o separa las columnas con punto y coma.";
}

// Agrega un mensaje sin pasar del máximo
function agregarMensaje(lista, texto) {
  if (lista.length < MAX_MENSAJES) lista.push(texto);
  else if (lista.length === MAX_MENSAJES) lista.push("… y más mensajes parecidos (corrige los primeros y vuelve a cargar).");
}

// Revisa que estén todas las columnas
function revisarColumnas(csv, necesarias, archivo, errores) {
  const faltan = necesarias.filter(function (c) { return !csv.encabezados.includes(c); });
  if (csv.encabezados.length === 0) {
    errores.push(archivo + ": el archivo está vacío.");
    return false;
  }
  if (faltan.length > 0) {
    errores.push(archivo + ": faltan las columnas " + faltan.join(", ") + ". Columnas encontradas: " +
      csv.encabezados.join(", ") + ". Deben ser: " + necesarias.join(", ") + ".");
    return false;
  }
  return true;
}

// Lee y valida los dos archivos. Devuelve los datos limpios y los mensajes.
// En las calles, u y v se cambian por la posición del nodo (0, 1, 2, ...).
function validarDatos(textoNodos, textoCalles) {
  const errores = [];
  const avisos = [];
  const csvN = leerCSV(textoNodos);
  const csvC = leerCSV(textoCalles);
  const okN = revisarColumnas(csvN, COLUMNAS_NODOS, "nodos.csv", errores);
  const okC = revisarColumnas(csvC, COLUMNAS_CALLES, "calles.csv", errores);
  if (!okN || !okC) return { errores: errores, avisos: avisos, nodos: [], calles: [] };

  for (const l of csvN.vacias) agregarMensaje(avisos, "nodos.csv, línea " + l + ": está vacía y se ignoró.");
  for (const l of csvC.vacias) agregarMensaje(avisos, "calles.csv, línea " + l + ": está vacía y se ignoró.");

  // ---------- nodos ----------
  const nodos = [];
  const posicionDe = {}; // id del nodo -> posición en el arreglo
  for (const fila of csvN.filas) {
    const t = fila.valores;
    const donde = "nodos.csv, línea " + fila.linea + ": ";
    const x = leerNumero(t.x);
    const y = leerNumero(t.y);
    const servicio = t.servicio.toLowerCase();
    let bien = true;
    if (fila.campos < COLUMNAS_NODOS.length - 1) {
      agregarMensaje(errores, donde + "tiene " + fila.campos + " valores y se esperaban al menos 3 (id, x, y).");
      bien = false;
    } else if (fila.campos > csvN.encabezados.length) {
      agregarMensaje(errores, donde + textoDeMas(fila, csvN.encabezados.length));
      bien = false;
    }
    if (t.id === "") { agregarMensaje(errores, donde + "falta el id."); bien = false; }
    else if (CARACTERES_PROHIBIDOS.test(t.id)) { agregarMensaje(errores, donde + "el id no puede tener los caracteres < > comillas ni &."); bien = false; }
    else if (posicionDe[t.id] !== undefined) { agregarMensaje(errores, donde + "el id " + t.id + " está repetido."); bien = false; }
    if (x === null || isNaN(x)) { agregarMensaje(errores, donde + "x debe ser un número (se leyó \"" + t.x + "\")."); bien = false; }
    if (y === null || isNaN(y)) { agregarMensaje(errores, donde + "y debe ser un número (se leyó \"" + t.y + "\")."); bien = false; }
    if (servicio !== "" && !TIPOS_SERVICIO[servicio]) {
      agregarMensaje(errores, donde + "servicio \"" + t.servicio + "\" no se reconoce. Debe ir vacío o ser hospital, escuela o centro.");
      bien = false;
    }
    if (!bien) continue;
    posicionDe[t.id] = nodos.length;
    nodos.push({ id: t.id, x: x, y: y, servicio: servicio === "" ? null : TIPOS_SERVICIO[servicio] });
  }
  if (csvN.filas.length === 0) errores.push("nodos.csv: no tiene ningún nodo (sólo el encabezado).");
  if (nodos.length > 0 && !nodos.some(function (n) { return n.servicio; })) {
    errores.push("nodos.csv: ningún nodo tiene servicio. Pon hospital, escuela o centro en la columna servicio de al menos uno.");
  }

  // ---------- calles ----------
  const calles = [];
  const idsCalles = {}; // con el id ya convertido: "1" y "01" son la misma calle
  for (const fila of csvC.filas) {
    const t = fila.valores;
    const donde = "calles.csv, línea " + fila.linea + " (calle " + (t.id || "sin id") + "): ";
    const longitud = leerNumero(t.longitud_m);
    const severidad = leerNumero(t.severidad);
    const flujo = leerNumero(t.flujo);
    const costo = leerNumero(t.costo);
    const idCalle = /^\d+$/.test(t.id) ? Number(t.id) : t.id; // los ids numéricos se guardan como número
    let bien = true;
    if (fila.campos > csvC.encabezados.length) {
      agregarMensaje(errores, donde + textoDeMas(fila, csvC.encabezados.length));
      bien = false;
    }
    if (t.id === "") { agregarMensaje(errores, donde + "falta el id."); bien = false; }
    else if (CARACTERES_PROHIBIDOS.test(t.id)) { agregarMensaje(errores, donde + "el id no puede tener los caracteres < > comillas ni &."); bien = false; }
    else if (idsCalles[idCalle]) { agregarMensaje(errores, donde + "el id está repetido (" + idsCalles[idCalle] + " ya se usó)."); bien = false; }
    if (posicionDe[t.u] === undefined) { agregarMensaje(errores, donde + "el nodo u = \"" + t.u + "\" no existe en nodos.csv."); bien = false; }
    if (posicionDe[t.v] === undefined) { agregarMensaje(errores, donde + "el nodo v = \"" + t.v + "\" no existe en nodos.csv."); bien = false; }
    if (t.u !== "" && t.u === t.v) { agregarMensaje(errores, donde + "u y v son el mismo nodo (" + t.u + ")."); bien = false; }
    if (longitud === null || isNaN(longitud) || longitud <= 0) {
      agregarMensaje(errores, donde + "longitud_m debe ser un número mayor que 0 (se leyó \"" + t.longitud_m +
        "\"). Dijkstra necesita pesos positivos.");
      bien = false;
    }
    if (severidad !== null && isNaN(severidad)) { agregarMensaje(errores, donde + "severidad no es un número (\"" + t.severidad + "\")."); bien = false; }
    if (flujo !== null && isNaN(flujo)) { agregarMensaje(errores, donde + "flujo no es un número (\"" + t.flujo + "\")."); bien = false; }
    if (costo !== null && isNaN(costo)) { agregarMensaje(errores, donde + "costo no es un número (\"" + t.costo + "\")."); bien = false; }
    if (severidad !== null && flujo === null) { agregarMensaje(errores, donde + "tiene severidad pero le falta el flujo."); bien = false; }
    if (!bien) continue;
    if (severidad === null && flujo !== null) {
      agregarMensaje(avisos, donde + "tiene flujo pero no severidad: se toma como calle en buen estado (sólo sirve para las distancias).");
    }
    idsCalles[idCalle] = t.id;
    calles.push({
      id: idCalle,
      u: posicionDe[t.u], v: posicionDe[t.v], uId: t.u, vId: t.v,
      longitud: longitud, severidad: severidad, flujo: flujo, costo: costo,
      danada: severidad !== null // sin severidad = calle en buen estado (sólo sirve para el grafo)
    });
  }
  if (csvC.filas.length === 0) errores.push("calles.csv: no tiene ninguna calle (sólo el encabezado).");
  if (calles.length > 0 && !calles.some(function (c) { return c.danada; })) {
    errores.push("calles.csv: ninguna calle tiene severidad. Las calles dañadas deben tener severidad y flujo.");
  }

  return { errores: errores, avisos: avisos, nodos: nodos, calles: calles };
}
