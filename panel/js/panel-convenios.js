/* =========================================================
   Panel Administrador — Convenios (Censo de formación técnica)
   ========================================================= */
(function () {
  "use strict";

  var P = window.Panel;

  var cargando = document.getElementById("panel-cargando");
  var metricas = document.getElementById("metricas-convenios");
  var bloques = document.getElementById("bloques-convenios");
  var tarjeta = document.getElementById("tarjeta-convenios");
  var barrasAreas = document.getElementById("barras-areas");
  var barrasTurnos = document.getElementById("barras-turnos");
  var barrasModalidad = document.getElementById("barras-modalidad");
  var buscador = document.getElementById("buscar-convenios");
  var filtroArea = document.getElementById("filtro-area");
  var filtroTurno = document.getElementById("filtro-turno");
  var filtroModalidad = document.getElementById("filtro-modalidad");
  var btnLimpiar = document.getElementById("btn-limpiar");
  var btnPdfGeneral = document.getElementById("btn-pdf-general");
  var btnPdfArea = document.getElementById("btn-pdf-area");
  var contenedorTabla = document.getElementById("tabla-convenios");
  var resumen = document.getElementById("resumen-convenios");

  var registros = [];
  var estado = { busqueda: "", area: "", turno: "", modalidad: "" };

  function nombreDe(fila) {
    var nombres = P.textoDe(P.valor(fila, ["nombres"]));
    var apellidos = P.textoDe(P.valor(fila, ["apellidos"]));
    var completo = [nombres, apellidos].filter(Boolean).join(" ");
    return completo || P.textoDe(P.valor(fila, ["nombre_completo", "nombre"])) || "Sin nombre";
  }

  function aLista(dato) {
    if (P.esVacio(dato)) return [];
    if (Array.isArray(dato)) {
      return dato.map(function (item) { return P.textoDe(item); }).filter(Boolean);
    }
    return [P.textoDe(dato)];
  }

  function areasDe(fila) {
    return aLista(P.valor(fila, ["areas", "p_areas", "areas_formacion", "areas_interes"]));
  }

  function turnosDe(fila) {
    return aLista(P.valor(fila, ["turno", "p_turno", "turnos"]));
  }

  function modalidadDe(fila) {
    return P.textoDe(P.valor(fila, ["modalidad", "p_modalidad"]));
  }

  function coincideLista(valores, filtro) {
    if (!filtro) return true;
    return valores.some(function (valor) {
      return P.normalizar(valor) === P.normalizar(filtro);
    });
  }

  function filtrados() {
    return registros.filter(function (fila) {
      if (estado.area && !coincideLista(areasDe(fila), estado.area)) return false;
      if (estado.turno && !coincideLista(turnosDe(fila), estado.turno)) return false;
      if (estado.modalidad && P.normalizar(modalidadDe(fila)) !== P.normalizar(estado.modalidad)) return false;
      return P.buscarEnFila(fila, estado.busqueda);
    });
  }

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

  function recolectar(filas, obtener) {
    var lista = [];
    filas.forEach(function (fila) {
      obtener(fila).forEach(function (item) { lista.push(item); });
    });
    return lista;
  }

  /* ---------- Métricas ---------- */
  function pintarMetricas() {
    var areas = claveUnica(recolectar(registros, areasDe)).length;
    var bachilleres = registros.filter(function (fila) {
      return P.normalizar(P.textoDe(P.valor(fila, ["bachiller"]))) === "si";
    }).length;
    var ultima = registros.reduce(function (maximo, fila) {
      var fecha = new Date(P.textoDe(P.valor(fila, ["creado_en", "created_at", "fecha_registro", "fecha"])));
      if (isNaN(fecha.getTime())) return maximo;
      return !maximo || fecha > maximo ? fecha : maximo;
    }, null);
    var fechas = ultima ? [P.formatearFecha(ultima.toISOString())] : [];

    P.metricas(metricas, [
      { etiqueta: "Total inscritos", valor: registros.length, nota: "Censo de formación técnica", color: "azul" },
      { etiqueta: "Áreas solicitadas", valor: areas, nota: "Áreas distintas con al menos un inscrito", color: "naranja" },
      { etiqueta: "Con título de bachiller", valor: bachilleres, nota: "Respuesta afirmativa", color: "verde" },
      { etiqueta: "Última inscripción", valor: fechas[0] || "—", nota: "Registro más reciente" }
    ]);
    metricas.hidden = false;
  }

  function claveUnica(lista) {
    var vistos = Object.create(null);
    var salida = [];
    lista.forEach(function (item) {
      if (!vistos[item]) { vistos[item] = true; salida.push(item); }
    });
    return salida;
  }

  /* ---------- Estadísticas ---------- */
  function pintarEstadisticas() {
    P.barras(barrasAreas, contar(recolectar(registros, areasDe)), registros.length || 1, function (area) {
      estado.area = estado.area === area ? "" : area;
      filtroArea.value = estado.area;
      pintarEstadisticas();
      pintarTabla();
    }, estado.area);

    P.barras(barrasTurnos, contar(recolectar(registros, turnosDe)), registros.length || 1);
    P.barras(barrasModalidad, contar(recolectar(registros, function (fila) {
      var modalidad = modalidadDe(fila);
      return modalidad ? [modalidad] : [];
    })), registros.length || 1);

    bloques.hidden = false;
  }

  /* ---------- Filtros ---------- */
  function llenarSelect(select, valores, etiquetaTodos) {
    var actual = select.value;
    select.innerHTML = "";
    select.appendChild(P.crear("option", { value: "", texto: etiquetaTodos }));
    valores.forEach(function (valor) {
      select.appendChild(P.crear("option", { value: valor, texto: valor }));
    });
    select.value = valores.indexOf(actual) > -1 ? actual : "";
  }

  function pintarFiltros() {
    llenarSelect(filtroArea, claveUnica(recolectar(registros, areasDe)).sort(), "Todas las áreas");
    llenarSelect(filtroTurno, claveUnica(recolectar(registros, turnosDe)).sort(), "Todos los turnos");
    llenarSelect(filtroModalidad, claveUnica(recolectar(registros, function (fila) {
      var modalidad = modalidadDe(fila);
      return modalidad ? [modalidad] : [];
    })).sort(), "Todas las modalidades");

    estado.area = filtroArea.value;
    estado.turno = filtroTurno.value;
    estado.modalidad = filtroModalidad.value;
  }

  /* ---------- Tabla ---------- */
  function pintarTabla() {
    var filas = filtrados();
    var partes = [];
    if (estado.area) partes.push("área: " + estado.area);
    if (estado.turno) partes.push("turno: " + estado.turno);
    if (estado.modalidad) partes.push("modalidad: " + estado.modalidad);
    if (estado.busqueda) partes.push("búsqueda: “" + estado.busqueda + "”");

    resumen.textContent = filas.length + (filas.length === 1 ? " persona" : " personas") +
      (partes.length ? " · " + partes.join(" · ") : "");

    P.tabla(contenedorTabla, {
      filas: filas,
      vacio: "No hay inscritos que coincidan con los filtros aplicados.",
      porPagina: 25,
      onFila: abrirDetalle,
      acciones: function (fila) {
        return P.botonesRegistro(fila, { editar: editarRegistro, eliminar: eliminarRegistro });
      },
      columnas: [
        {
          titulo: "Inscrito",
          render: function (fila) {
            return P.pila(nombreDe(fila), P.textoDe(P.valor(fila, ["cedula"])));
          }
        },
        {
          titulo: "Contacto",
          render: function (fila) {
            return P.pila(
              P.textoDe(P.valor(fila, ["correo"])),
              P.textoDe(P.valor(fila, ["telefono"]))
            );
          }
        },
        {
          titulo: "Áreas de formación",
          render: function (fila) { return P.chipsDe(areasDe(fila)); }
        },
        {
          titulo: "Turno",
          render: function (fila) { return P.chipsDe(turnosDe(fila)); }
        },
        { titulo: "Modalidad", render: function (fila) { return modalidadDe(fila); } },
        { titulo: "Fecha", render: function (fila) { return P.fechaDe(fila); } }
      ]
    });
  }

  /* ---------- Detalle ---------- */
  var ORDEN_DETALLE = [
    "nombres", "apellidos", "cedula", "nacimiento", "fecha_nacimiento", "direccion",
    "telefono", "correo", "bachiller", "serial_titulo", "anio_egreso",
    "universitarios", "carrera", "semestre", "institucion",
    "areas", "turno", "modalidad", "fecha_registro"
  ];

  function abrirDetalle(fila) {
    var lista = P.crear("dl", { clase: "detalle-lista" });
    var vistos = Object.create(null);

    function agregar(etiquetaTexto, valorTexto) {
      if (!valorTexto) return;
      lista.appendChild(P.crear("dt", { texto: etiquetaTexto }));
      lista.appendChild(P.crear("dd", { texto: valorTexto }));
    }

    ORDEN_DETALLE.forEach(function (clave) {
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
      titulo: nombreDe(fila),
      subtitulo: "Censo de formación técnica · " + (P.fechaDe(fila) || "sin fecha"),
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
          texto: "Constancia en PDF",
          clase: "boton--acento",
          onClick: function (cerrar) {
            generarPdfPersona(fila);
            cerrar();
          }
        }
      ]
    });
  }

  /* ---------- PDF ---------- */
  function pdfListo() {
    if (window.PanelPDF && window.PanelPDF.disponible()) return true;
    P.toast("La librería de PDF no está disponible. Revisa tu conexión.", "error");
    return false;
  }

  function generarPdfPersona(fila) {
    if (!pdfListo()) return;

    var PDF = window.PanelPDF;
    var doc = PDF.nuevo("portrait");
    var areas = areasDe(fila);
    var turnos = turnosDe(fila);

    var y = PDF.cabecera(
      doc,
      "Constancia de inscripción",
      "Censo de formación técnica del convenio",
      "Inscrito: " + nombreDe(fila)
    );

    var pares = [
      ["Nombre y apellido", nombreDe(fila)],
      ["Cédula de identidad", P.textoDe(P.valor(fila, ["cedula"])) || "—"],
      ["Fecha de nacimiento", P.textoDe(P.valor(fila, ["nacimiento", "fecha_nacimiento"])) || "—"],
      ["Teléfono", P.textoDe(P.valor(fila, ["telefono"])) || "—"],
      ["Correo electrónico", P.textoDe(P.valor(fila, ["correo"])) || "—"],
      ["Dirección", P.textoDe(P.valor(fila, ["direccion"])) || "—"],
      ["Título de bachiller", P.textoDe(P.valor(fila, ["bachiller"])) || "—"]
    ];

    var serial = P.textoDe(P.valor(fila, ["serial_titulo"]));
    var anioEgreso = P.textoDe(P.valor(fila, ["anio_egreso"]));
    if (serial) pares.push(["Serial del título", serial]);
    if (anioEgreso) pares.push(["Año de egreso", anioEgreso]);

    var universitarios = P.textoDe(P.valor(fila, ["universitarios"]));
    if (universitarios) pares.push(["Estudios universitarios", universitarios]);

    var carrera = P.textoDe(P.valor(fila, ["carrera"]));
    var semestre = P.textoDe(P.valor(fila, ["semestre"]));
    var institucion = P.textoDe(P.valor(fila, ["institucion"]));
    if (carrera) pares.push(["Carrera", carrera]);
    if (semestre) pares.push(["Semestre", semestre]);
    if (institucion) pares.push(["Institución", institucion]);

    pares.push(["Modalidad solicitada", modalidadDe(fila) || "—"]);
    pares.push(["Turno(s) solicitado(s)", turnos.join(", ") || "—"]);
    pares.push(["Fecha de registro", P.fechaDe(fila) || "—"]);

    y = PDF.bloqueDatos(doc, pares, y);

    PDF.tabla(doc, ["N°", "Área de formación técnica solicitada"],
      (areas.length ? areas : ["Sin áreas registradas"]).map(function (area, indice) {
        return [String(indice + 1), area];
      }),
      y, { columnStyles: { 0: { cellWidth: 12, halign: "center" } } });

    PDF.guardar(doc, "constancia-" + nombreDe(fila));
  }

  function generarPdfGeneral() {
    if (!pdfListo()) return;

    var filas = filtrados();
    if (!filas.length) {
      P.toast("No hay inscritos para incluir en el PDF.", "error");
      return;
    }

    var PDF = window.PanelPDF;
    var doc = PDF.nuevo("landscape");
    var conteoAreas = contar(recolectar(filas, areasDe));

    var y = PDF.cabecera(
      doc,
      "Inscripciones al censo de formación técnica",
      "Listado general de personas inscritas",
      "Total: " + filas.length + " personas"
    );

    y = PDF.textoLibre(doc, "Resumen por área de formación", [
      conteoAreas.map(function (item) { return item.valor + ": " + item.conteo; }).join("  ·  ")
    ], y);

    PDF.tabla(doc, [
      "N°", "Nombre y apellido", "Cédula", "Teléfono", "Correo", "Áreas solicitadas", "Turno", "Modalidad", "Registro"
    ], filas.map(function (fila, indice) {
      return [
        String(indice + 1),
        nombreDe(fila),
        P.textoDe(P.valor(fila, ["cedula"])),
        P.textoDe(P.valor(fila, ["telefono"])),
        P.textoDe(P.valor(fila, ["correo"])),
        areasDe(fila).join("; "),
        turnosDe(fila).join(", "),
        modalidadDe(fila),
        P.fechaDe(fila)
      ];
    }), y, {
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 38 },
        2: { cellWidth: 20 },
        3: { cellWidth: 24 },
        4: { cellWidth: 44 },
        6: { cellWidth: 24 },
        7: { cellWidth: 26 }
      }
    });

    PDF.guardar(doc, "inscripciones-convenio");
  }

  function generarPdfArea() {
    if (!pdfListo()) return;

    var PDF = window.PanelPDF;
    var filas = filtrados();

    if (!filas.length) {
      P.toast("No hay inscritos para incluir en el PDF.", "error");
      return;
    }

    if (!estado.area) {
      var doc = PDF.nuevo("portrait");
      var conteo = contar(recolectar(filas, areasDe)).sort(function (a, b) { return b.conteo - a.conteo; });
      var y = PDF.cabecera(
        doc,
        "Inscritos por área de formación técnica",
        "Resumen de demanda por área del convenio",
        "Total de inscritos: " + filas.length
      );

      PDF.tabla(doc, ["N°", "Área de formación técnica", "Inscritos", "% del total"],
        conteo.map(function (item, indice) {
          return [
            String(indice + 1),
            item.valor,
            String(item.conteo),
            Math.round((item.conteo / filas.length) * 100) + "%"
          ];
        }), y, {
          columnStyles: {
            0: { cellWidth: 12, halign: "center" },
            2: { cellWidth: 22, halign: "center" },
            3: { cellWidth: 24, halign: "center" }
          }
        });

      PDF.guardar(doc, "cantidad-por-area");
      P.toast("Selecciona un área para descargar el listado nominal de esa área.");
      return;
    }

    var inscritos = filas.filter(function (fila) {
      return coincideLista(areasDe(fila), estado.area);
    });

    var docArea = PDF.nuevo("landscape");
    var inicio = PDF.cabecera(
      docArea,
      "Inscritos · " + estado.area,
      "Censo de formación técnica del convenio",
      "Personas inscritas en esta área: " + inscritos.length
    );

    PDF.tabla(docArea, [
      "N°", "Nombre y apellido", "Cédula", "Teléfono", "Correo", "Turno", "Modalidad", "Registro"
    ], inscritos.map(function (fila, indice) {
      return [
        String(indice + 1),
        nombreDe(fila),
        P.textoDe(P.valor(fila, ["cedula"])),
        P.textoDe(P.valor(fila, ["telefono"])),
        P.textoDe(P.valor(fila, ["correo"])),
        turnosDe(fila).join(", "),
        modalidadDe(fila),
        P.fechaDe(fila)
      ];
    }), inicio, {
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 44 },
        2: { cellWidth: 22 },
        3: { cellWidth: 28 },
        4: { cellWidth: 56 },
        5: { cellWidth: 26 },
        6: { cellWidth: 28 }
      }
    });

    PDF.guardar(docArea, "inscritos-" + estado.area);
  }

  /* ---------- Edición y eliminación ---------- */
  function refrescar() {
    if (!registros.length) {
      metricas.hidden = true;
      bloques.hidden = true;
      tarjeta.hidden = true;
      if (cargando) cargando.hidden = true;
      P.aviso(document.querySelector("[data-error-panel]"), null,
        "Todavía no hay personas inscritas en el censo de formación técnica.");
      return;
    }
    P.aviso(document.querySelector("[data-error-panel]"), null, "");
    pintarFiltros();
    pintarMetricas();
    pintarEstadisticas();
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
    P.editarRegistro("convenios_censo", fila, reemplazarRegistro);
  }

  function eliminarRegistro(fila) {
    P.eliminarRegistro("convenios_censo", fila, quitarRegistro);
  }

  /* ---------- Eventos ---------- */
  buscador.addEventListener("input", P.debounce(function () {
    estado.busqueda = buscador.value.trim();
    pintarTabla();
  }, 200));

  filtroArea.addEventListener("change", function () {
    estado.area = filtroArea.value;
    pintarEstadisticas();
    pintarTabla();
  });

  filtroTurno.addEventListener("change", function () {
    estado.turno = filtroTurno.value;
    pintarTabla();
  });

  filtroModalidad.addEventListener("change", function () {
    estado.modalidad = filtroModalidad.value;
    pintarTabla();
  });

  btnLimpiar.addEventListener("click", function () {
    estado = { busqueda: "", area: "", turno: "", modalidad: "" };
    buscador.value = "";
    filtroArea.value = "";
    filtroTurno.value = "";
    filtroModalidad.value = "";
    pintarEstadisticas();
    pintarTabla();
  });

  btnPdfGeneral.addEventListener("click", generarPdfGeneral);
  btnPdfArea.addEventListener("click", generarPdfArea);

  /* ---------- Arranque ---------- */
  P.iniciar()
    .then(function () { return P.cargarTabla("convenios_censo"); })
    .then(function (filas) {
      registros = filas;
      if (cargando) cargando.hidden = true;

      if (!filas.length) {
        P.aviso(document.querySelector("[data-error-panel]"), null,
          "Todavía no hay personas inscritas en el censo de formación técnica.");
        return;
      }

      pintarMetricas();
      pintarEstadisticas();
      pintarFiltros();
      pintarTabla();
      tarjeta.hidden = false;
    })
    .catch(function (err) {
      if (cargando) cargando.hidden = true;
      P.errorFatal(err);
    });
})();
