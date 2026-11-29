/* =========================================================
   Panel Administrador — Resumen general
   ========================================================= */
(function () {
  "use strict";

  var P = window.Panel;

  var cargando = document.getElementById("panel-cargando");
  var metricas = document.getElementById("metricas-inicio");
  var graficos = document.getElementById("graficos-inicio");
  var accesos = document.getElementById("accesos");
  var barrasCategorias = document.getElementById("barras-categorias");
  var barrasAreas = document.getElementById("barras-areas");

  function contar(coleccion) {
    var mapa = Object.create(null);
    coleccion.forEach(function (item) {
      if (!item) return;
      mapa[item] = (mapa[item] || 0) + 1;
    });
    return Object.keys(mapa)
      .map(function (clave) { return { valor: clave, conteo: mapa[clave] }; })
      .sort(function (a, b) { return b.conteo - a.conteo; });
  }

  function categoriasDe(filas) {
    return filas.map(function (fila) {
      return P.textoDe(P.valor(fila, ["categoria", "p_categoria", "tipo_agremiado", "tipo"])) || "Sin categoría";
    });
  }

  function areasDe(filas) {
    var lista = [];
    filas.forEach(function (fila) {
      var areas = P.valor(fila, ["areas", "p_areas", "areas_formacion", "areas_interes"]);
      if (Array.isArray(areas)) {
        areas.forEach(function (area) {
          var texto = P.textoDe(area);
          if (texto) lista.push(texto);
        });
      } else if (!P.esVacio(areas)) {
        lista.push(P.textoDe(areas));
      }
    });
    return lista;
  }

  function cargarSeguro(tabla) {
    return P.cargarTabla(tabla).catch(function () { return []; });
  }

  function ocultarCargando() {
    if (cargando) cargando.hidden = true;
  }

  function iniciar() {
    Promise.all([
      cargarSeguro("agremiados"),
      cargarSeguro("convenios_censo"),
      cargarSeguro("programas_diagnosticos"),
      cargarSeguro("programas_postulaciones")
    ]).then(function (resultados) {
      var agremiados = resultados[0];
      var convenios = resultados[1];
      var diagnosticos = resultados[2];
      var postulaciones = resultados[3];

      ocultarCargando();

      P.metricas(metricas, [
        { etiqueta: "Agremiados", valor: agremiados.length, nota: "Formulario de afiliación", color: "azul" },
        { etiqueta: "Inscritos a convenios", valor: convenios.length, nota: "Censo de formación técnica", color: "naranja" },
        { etiqueta: "Diagnósticos", valor: diagnosticos.length, nota: "Programa de diagnóstico comunitario" },
        { etiqueta: "Postulaciones", valor: postulaciones.length, nota: "Postulaciones sectoriales", color: "verde" }
      ]);
      metricas.hidden = false;

      P.barras(barrasCategorias, contar(categoriasDe(agremiados)), agremiados.length || 1);
      P.barras(barrasAreas, contar(areasDe(convenios)).slice(0, 8), convenios.length || 1);
      graficos.hidden = false;
      accesos.hidden = false;
    }).catch(function (err) {
      ocultarCargando();
      P.errorFatal(err);
    });
  }

  P.iniciar().then(iniciar).catch(function (err) {
    ocultarCargando();
    P.errorFatal(err);
  });
})();
