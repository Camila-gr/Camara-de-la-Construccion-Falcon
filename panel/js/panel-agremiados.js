/* =========================================================
   Panel Administrador — Agremiados
   ========================================================= */
(function () {
  "use strict";

  var P = window.Panel;

  var cargando = document.getElementById("panel-cargando");
  var metricas = document.getElementById("metricas-agremiados");
  var tarjeta = document.getElementById("tarjeta-agremiados");
  var chips = document.getElementById("chips-categoria");
  var buscador = document.getElementById("buscar-agremiados");
  var contenedorTabla = document.getElementById("tabla-agremiados");
  var resumen = document.getElementById("resumen-agremiados");
  var btnPdf = document.getElementById("btn-pdf-agremiados");

  var registros = [];
  var estado = { categoria: "Todas", busqueda: "" };

  var CAMPOS_DETALLE = [
    "categoria", "nombre", "nombres", "apellidos", "cedula", "nacimiento",
    "fecha_nacimiento", "correo", "rif", "registro_o_titulo",
    "registro_mercantil", "profesion", "institucion", "anio_graduacion",
    "extra_info", "direccion", "telefono", "creado_en", "created_at"
  ];

  function categoriaDe(fila) {
    return P.textoDe(P.valor(fila, ["categoria", "p_categoria", "tipo_agremiado", "tipo"])) || "Sin categoría";
  }

  function coincideCategoria(categoria, filtro) {
    if (!filtro || filtro === "Todas") return true;
    return P.normalizar(categoria).indexOf(P.normalizar(filtro)) > -1;
  }

  function filtrados() {
    return registros.filter(function (fila) {
      if (!coincideCategoria(categoriaDe(fila), estado.categoria)) return false;
      return P.buscarEnFila(fila, estado.busqueda);
    });
  }

  function sinDatos() {
    registros = [];
    if (cargando) cargando.hidden = true;
    P.aviso(document.querySelector("[data-error-panel]"), null,
      "Todavía no hay agremiados registrados en la base de datos.");
  }

  /* ---------- Métricas y chips ---------- */
  function pintarMetricas() {
    var total = registros.length;
    var empresas = registros.filter(function (f) { return coincideCategoria(categoriaDe(f), "empresa"); }).length;
    var profesionales = registros.filter(function (f) { return coincideCategoria(categoriaDe(f), "profesional"); }).length;
    var proveedores = registros.filter(function (f) { return coincideCategoria(categoriaDe(f), "proveedor"); }).length;

    P.metricas(metricas, [
      { etiqueta: "Total de agremiados", valor: total, nota: "Todos los formularios", color: "azul" },
      { etiqueta: "Empresas", valor: empresas, nota: "Categoría A" },
      { etiqueta: "Profesionales", valor: profesionales, nota: "Categoría B", color: "naranja" },
      { etiqueta: "Proveedores", valor: proveedores, nota: "Categoría C", color: "verde" }
    ]);
    metricas.hidden = false;
  }

  function pintarChips() {
    chips.innerHTML = "";

    var conteos = { Todas: registros.length };
    registros.forEach(function (fila) {
      var cat = categoriaDe(fila);
      conteos[cat] = (conteos[cat] || 0) + 1;
    });

    if (!Object.prototype.hasOwnProperty.call(conteos, estado.categoria)) {
      estado.categoria = "Todas";
    }

    Object.keys(conteos).forEach(function (nombre) {
      var activo = estado.categoria === nombre;
      chips.appendChild(P.crear("button", {
        type: "button",
        clase: "chip",
        "aria-pressed": String(activo),
        onclick: function () {
          estado.categoria = nombre;
          pintarChips();
          pintarTabla();
        }
      }, [
        document.createTextNode(nombre),
        P.crear("span", { clase: "chip__cuenta", texto: String(conteos[nombre]) })
      ]));
    });
  }

  /* ---------- Tabla ---------- */
  function pintarTabla() {
    var filas = filtrados();

    resumen.textContent = filas.length + (filas.length === 1 ? " registro" : " registros") +
      (estado.categoria !== "Todas" ? " · " + estado.categoria : "") +
      (estado.busqueda ? " · búsqueda: “" + estado.busqueda + "”" : "");

    P.tabla(contenedorTabla, {
      filas: filas,
      vacio: "No hay agremiados que coincidan con los filtros aplicados.",
      onFila: abrirDetalle,
      acciones: function (fila) {
        return P.botonesRegistro(fila, { editar: editarRegistro, eliminar: eliminarRegistro });
      },
      columnas: [
        {
          titulo: "Agremiado",
          render: function (fila) {
            return P.pila(P.nombreDe(fila), P.textoDe(P.valor(fila, ["cedula"])));
          }
        },
        { titulo: "Categoría", render: function (fila) { return categoriaDe(fila); } },
        { titulo: "RIF", render: function (fila) { return P.textoDe(P.valor(fila, ["rif"])); } },
        { titulo: "Correo", render: function (fila) { return P.textoDe(P.valor(fila, ["correo", "email"])); } },
        {
          titulo: "Registro o título",
          render: function (fila) { return P.textoDe(P.valor(fila, ["registro_o_titulo", "registro_mercantil"])); }
        },
        { titulo: "Fecha", render: function (fila) { return P.fechaDe(fila); } }
      ]
    });
  }

  /* ---------- Detalle ---------- */
  function abrirDetalle(fila) {
    var vistos = Object.create(null);
    var lista = P.crear("dl", { clase: "detalle-lista" });

    function agregar(etiquetaTexto, valorTexto) {
      if (!valorTexto) return;
      lista.appendChild(P.crear("dt", { texto: etiquetaTexto }));
      lista.appendChild(P.crear("dd", { texto: valorTexto }));
    }

    CAMPOS_DETALLE.forEach(function (clave) {
      var claveReal = P.claveDe(fila, [clave]);
      if (!claveReal) return;
      vistos[P.sinPrefijo(claveReal)] = true;
      agregar(P.etiqueta(claveReal), P.textoDe(fila[claveReal]));
    });

    Object.keys(fila).forEach(function (clave) {
      if (P.sinPrefijo(clave) === "id") return;
      if (vistos[P.sinPrefijo(clave)]) return;
      agregar(P.etiqueta(clave), P.textoDe(fila[clave]));
    });

    P.modal({
      titulo: P.nombreDe(fila),
      subtitulo: categoriaDe(fila) + " · " + (P.fechaDe(fila) || "sin fecha"),
      contenido: lista,
      acciones: [
        {
          texto: "Editar",
          clase: "boton--claro",
          onClick: function (cerrar) {
            cerrar();
            editarRegistro(fila);
          }
        },
        {
          texto: "Eliminar",
          clase: "boton--peligro",
          onClick: function (cerrar) {
            cerrar();
            eliminarRegistro(fila);
          }
        },
        {
          texto: "PDF de esta categoría",
          clase: "boton--acento",
          onClick: function (cerrar) {
            cerrar();
            generarPdf(categoriaDe(fila));
          }
        }
      ]
    });
  }

  /* ---------- PDF ---------- */
  function generarPdf(categoria) {
    if (!window.PanelPDF || !window.PanelPDF.disponible()) {
      P.toast("La librería de PDF no está disponible. Revisa tu conexión.", "error");
      return;
    }

    var filas = filtrados();
    var tituloFiltro = categoria || estado.categoria;
    if (tituloFiltro && tituloFiltro !== "Todas") {
      filas = filas.filter(function (fila) { return coincideCategoria(categoriaDe(fila), tituloFiltro); });
    }

    if (!filas.length) {
      P.toast("No hay agremiados para incluir en el PDF.", "error");
      return;
    }

    var PDF = window.PanelPDF;
    var doc = PDF.nuevo(filas.length > 6 ? "landscape" : "portrait");

    var categorias = {};
    filas.forEach(function (fila) {
      var cat = categoriaDe(fila);
      categorias[cat] = (categorias[cat] || 0) + 1;
    });

    var resumenTexto = Object.keys(categorias).map(function (cat) {
      return cat + ": " + categorias[cat];
    }).join("  ·  ");

    var y = PDF.cabecera(
      doc,
      "Agremiados" + (tituloFiltro && tituloFiltro !== "Todas" ? " · " + tituloFiltro : ""),
      "Listado de agremiados registrados en el sitio web",
      "Total: " + filas.length + " registros"
    );

    y = PDF.textoLibre(doc, "Resumen por categoría", [
      resumenTexto || "Sin categorías registradas.",
      estado.busqueda ? "Búsqueda aplicada: “" + estado.busqueda + "”." : ""
    ].filter(Boolean), y);

    PDF.tabla(doc, [
      "N°", "Nombre y apellido", "Cédula", "Categoría", "RIF", "Correo", "Registro o título", "Registro"
    ], filas.map(function (fila, indice) {
      return [
        String(indice + 1),
        P.nombreDe(fila),
        P.textoDe(P.valor(fila, ["cedula"])),
        categoriaDe(fila),
        P.textoDe(P.valor(fila, ["rif"])),
        P.textoDe(P.valor(fila, ["correo", "email"])),
        P.textoDe(P.valor(fila, ["registro_o_titulo", "registro_mercantil"])),
        P.fechaDe(fila)
      ];
    }), y, {
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 42 },
        2: { cellWidth: 22 },
        3: { cellWidth: 24 },
        4: { cellWidth: 26 }
      }
    });

    PDF.guardar(doc, "agremiados-" + (tituloFiltro || "todas"));
  }

  /* ---------- Edición y eliminación ---------- */
  function refrescar() {
    if (!registros.length) {
      metricas.hidden = true;
      tarjeta.hidden = true;
      if (cargando) cargando.hidden = true;
      P.aviso(document.querySelector("[data-error-panel]"), null,
        "Todavía no hay agremiados registrados en la base de datos.");
      return;
    }
    P.aviso(document.querySelector("[data-error-panel]"), null, "");
    pintarMetricas();
    pintarChips();
    pintarTabla();
    tarjeta.hidden = false;
  }

  function reemplazarRegistro(nueva) {
    var id = P.idDe(nueva);
    registros = registros.map(function (fila) {
      return P.idDe(fila) === id ? nueva : fila;
    });
    refrescar();
  }

  function quitarRegistro(eliminada) {
    var id = P.idDe(eliminada);
    registros = registros.filter(function (fila) { return P.idDe(fila) !== id; });
    refrescar();
  }

  function editarRegistro(fila) {
    P.editarRegistro("agremiados", fila, reemplazarRegistro);
  }

  function eliminarRegistro(fila) {
    P.eliminarRegistro("agremiados", fila, quitarRegistro);
  }

  /* ---------- Eventos ---------- */
  buscador.addEventListener("input", P.debounce(function () {
    estado.busqueda = buscador.value.trim();
    pintarTabla();
  }, 200));

  btnPdf.addEventListener("click", function () {
    generarPdf(estado.categoria);
  });

  /* ---------- Arranque ---------- */
  P.iniciar()
    .then(function () { return P.cargarTabla("agremiados"); })
    .then(function (filas) {
      registros = filas;
      if (cargando) cargando.hidden = true;
      if (!filas.length) {
        sinDatos();
        return;
      }
      pintarMetricas();
      pintarChips();
      pintarTabla();
      tarjeta.hidden = false;
    })
    .catch(function (err) {
      if (cargando) cargando.hidden = true;
      P.errorFatal(err);
    });
})();
