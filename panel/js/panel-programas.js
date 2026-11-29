/* =========================================================
   Panel Administrador — Programas
   Diagnóstico comunitario y postulaciones sectoriales.
   ========================================================= */
(function () {
  "use strict";

  var P = window.Panel;

  var cargando = document.getElementById("panel-cargando");
  var pestanas = document.getElementById("pestanas-programas");
  var metricas = document.getElementById("metricas-programas");
  var tarjetaFiltros = document.getElementById("tarjeta-filtros-programas");
  var tarjetaTabla = document.getElementById("tarjeta-programas");
  var tituloTabla = document.getElementById("titulo-tabla-programas");
  var buscador = document.getElementById("buscar-programas");
  var filtroParroquia = document.getElementById("filtro-parroquia");
  var filtroGrupo = document.getElementById("filtro-grupo");
  var filtroPregunta = document.getElementById("filtro-pregunta");
  var btnLimpiar = document.getElementById("btn-limpiar-programas");
  var barrasPregunta = document.getElementById("barras-pregunta");
  var notaPregunta = document.getElementById("nota-pregunta");
  var contenedorTabla = document.getElementById("tabla-programas");
  var resumen = document.getElementById("resumen-programas");

  var TABLAS = {
    diagnostico: "programas_diagnosticos",
    postulacion: "programas_postulaciones"
  };

  var GRUPOS = {
    parroquia: "Territorio",
    sector: "Territorio",
    direccion: "Territorio",
    cantidad_familias: "Territorio",
    edad: "Perfil socioeconómico",
    ocupacion: "Perfil socioeconómico",
    ingresos: "Perfil socioeconómico",
    aportantes: "Perfil socioeconómico",
    habitantes: "Perfil socioeconómico",
    calidad_vida: "Perfil socioeconómico",
    serv_agua: "Servicios públicos",
    serv_aseo: "Servicios públicos",
    serv_electricidad: "Servicios públicos",
    serv_vialidad: "Servicios públicos",
    serv_transporte: "Servicios públicos",
    serv_seguridad: "Servicios públicos",
    serv_deporte: "Servicios públicos",
    perfil_alcalde: "Liderazgo y gestión",
    cualidades_lider: "Liderazgo y gestión",
    estilo_gestion: "Liderazgo y gestión",
    prioridades: "Prioridades y propuestas",
    economia_iniciativa: "Prioridades y propuestas",
    juventud_proyectos: "Prioridades y propuestas",
    via_participacion: "Prioridades y propuestas",
    ejes_apoyo: "Postulación",
    voluntarios: "Postulación",
    voluntarios_cantidad: "Postulación",
    espacio_fisico: "Postulación",
    espacio_cual: "Postulación",
    enlace_nombre: "Enlace comunitario",
    enlace_cedula: "Enlace comunitario",
    enlace_telefono: "Enlace comunitario",
    enlace_cargo: "Enlace comunitario",
    suplente_nombre: "Enlace comunitario",
    suplente_cedula: "Enlace comunitario",
    suplente_telefono: "Enlace comunitario",
    problema_grave: "Respuestas abiertas",
    propuesta_obra: "Respuestas abiertas",
    descripcion_solicitud: "Respuestas abiertas"
  };

  var ABIERTAS = ["problema_grave", "propuesta_obra", "descripcion_solicitud", "direccion"];

  var estado = {
    pestana: "diagnostico",
    busqueda: "",
    parroquia: "",
    grupo: "",
    pregunta: "",
    respuesta: ""
  };

  var cache = { diagnostico: null, postulacion: null };
  var preguntasPorTabla = {};

  /* =========================================================
     Utilidades de datos
     ========================================================= */
  function registrosActuales() {
    return cache[estado.pestana] || [];
  }

  function grupoDe(clave) {
    return GRUPOS[P.sinPrefijo(clave)] || "Otros datos";
  }

  function esAbierta(clave) {
    return ABIERTAS.indexOf(P.sinPrefijo(clave)) > -1;
  }

  function aLista(dato) {
    if (P.esVacio(dato)) return [];
    if (Array.isArray(dato)) {
      return dato.map(function (item) { return P.textoDe(item); }).filter(Boolean);
    }
    return [P.textoDe(dato)];
  }

  function parroquiaDe(fila) {
    return P.textoDe(P.valor(fila, ["parroquia", "p_parroquia"]));
  }

  function nombrePersona(fila) {
    var nombres = P.textoDe(P.valor(fila, ["nombres"]));
    var apellidos = P.textoDe(P.valor(fila, ["apellidos"]));
    var completo = [nombres, apellidos].filter(Boolean).join(" ");
    if (completo) return completo;
    return P.textoDe(P.valor(fila, ["nombre_completo", "nombre", "enlace_nombre"])) ||
      "Respuesta " + (P.idDe(fila).slice(0, 8) || "sin identificador");
  }

  function claveUnica(lista) {
    var vistos = Object.create(null);
    var salida = [];
    lista.forEach(function (item) {
      if (!vistos[item]) { vistos[item] = true; salida.push(item); }
    });
    return salida;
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

  /* =========================================================
     Preguntas disponibles
     ========================================================= */
  function calcularPreguntas(filas) {
    var claves = Object.create(null);
    filas.forEach(function (fila) {
      Object.keys(fila).forEach(function (clave) {
        claves[clave] = true;
      });
    });

    return Object.keys(claves)
      .filter(function (clave) {
        var base = P.sinPrefijo(clave);
        if (base === "id") return false;
        if (P.clavesIdentidad.indexOf(base) > -1) return false;
        return true;
      })
      .map(function (clave) {
        return {
          clave: clave,
          etiqueta: P.etiqueta(clave),
          grupo: grupoDe(clave),
          abierta: esAbierta(clave)
        };
      })
      .sort(function (a, b) {
        if (a.grupo === b.grupo) return a.etiqueta.localeCompare(b.etiqueta, "es");
        return a.grupo.localeCompare(b.grupo, "es");
      });
  }

  function preguntas() {
    return preguntasPorTabla[estado.pestana] || [];
  }

  function preguntaActual() {
    var lista = preguntas();
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].clave === estado.pregunta) return lista[i];
    }
    return null;
  }

  /* =========================================================
     Filtros
     ========================================================= */
  function filasFiltradas(ignorarRespuesta) {
    var pregunta = preguntaActual();

    return registrosActuales().filter(function (fila) {
      if (estado.parroquia && P.normalizar(parroquiaDe(fila)) !== P.normalizar(estado.parroquia)) return false;
      if (estado.respuesta && pregunta && !ignorarRespuesta) {
        var valores = aLista(fila[pregunta.clave]);
        var coincide = valores.some(function (valor) {
          return P.normalizar(valor) === P.normalizar(estado.respuesta);
        });
        if (!coincide) return false;
      }
      return P.buscarEnFila(fila, estado.busqueda);
    });
  }

  /* =========================================================
     Métricas
     ========================================================= */
  function pintarMetricas() {
    var filas = registrosActuales();
    var parroquias = claveUnica(filas.map(parroquiaDe).filter(Boolean));
    var sectores = claveUnica(filas.map(function (fila) {
      return P.textoDe(P.valor(fila, ["sector", "p_sector"]));
    }).filter(Boolean));

    var ultima = filas.reduce(function (maximo, fila) {
      var fecha = new Date(P.textoDe(P.valor(fila, ["creado_en", "created_at", "fecha_registro", "fecha_solicitud"])));
      if (isNaN(fecha.getTime())) return maximo;
      return !maximo || fecha > maximo ? fecha : maximo;
    }, null);

    if (estado.pestana === "diagnostico") {
      P.metricas(metricas, [
        { etiqueta: "Diagnósticos recibidos", valor: filas.length, nota: "Formulario comunitario", color: "azul" },
        { etiqueta: "Parroquias", valor: parroquias.length, nota: parroquias.join(", ") || "Sin datos", color: "naranja" },
        { etiqueta: "Sectores", valor: sectores.length, nota: "Sectores o urbanizaciones mencionadas", color: "verde" },
        { etiqueta: "Última respuesta", valor: ultima ? P.formatearFecha(ultima.toISOString()) : "—", nota: "Registro más reciente" }
      ]);
    } else {
      var familias = filas.reduce(function (total, fila) {
        var numero = parseInt(P.textoDe(P.valor(fila, ["cantidad_familias", "p_cantidad_familias"])), 10);
        return total + (isNaN(numero) ? 0 : numero);
      }, 0);

      P.metricas(metricas, [
        { etiqueta: "Postulaciones", valor: filas.length, nota: "Solicitudes sectoriales", color: "azul" },
        { etiqueta: "Familias beneficiadas", valor: familias, nota: "Suma declarada en las solicitudes", color: "naranja" },
        { etiqueta: "Parroquias", valor: parroquias.length, nota: parroquias.join(", ") || "Sin datos", color: "verde" },
        { etiqueta: "Última respuesta", valor: ultima ? P.formatearFecha(ultima.toISOString()) : "—", nota: "Registro más reciente" }
      ]);
    }

    metricas.hidden = false;
  }

  /* =========================================================
     Selectores
     ========================================================= */
  function llenarParroquias() {
    var valores = claveUnica(registrosActuales().map(parroquiaDe).filter(Boolean)).sort();
    filtroParroquia.innerHTML = "";
    filtroParroquia.appendChild(P.crear("option", { value: "", texto: "Todas las parroquias" }));
    valores.forEach(function (valor) {
      filtroParroquia.appendChild(P.crear("option", { value: valor, texto: valor }));
    });
    filtroParroquia.value = valores.indexOf(estado.parroquia) > -1 ? estado.parroquia : "";
    estado.parroquia = filtroParroquia.value;
  }

  function llenarGrupos() {
    var grupos = claveUnica(preguntas().map(function (item) { return item.grupo; })).sort();
    filtroGrupo.innerHTML = "";
    filtroGrupo.appendChild(P.crear("option", { value: "", texto: "Todos los tipos" }));
    grupos.forEach(function (grupo) {
      filtroGrupo.appendChild(P.crear("option", { value: grupo, texto: grupo }));
    });
    filtroGrupo.value = grupos.indexOf(estado.grupo) > -1 ? estado.grupo : "";
  }

  function llenarPreguntas() {
    var lista = preguntas().filter(function (item) {
      return !estado.grupo || item.grupo === estado.grupo;
    });

    var porGrupo = Object.create(null);
    lista.forEach(function (item) {
      if (!porGrupo[item.grupo]) porGrupo[item.grupo] = [];
      porGrupo[item.grupo].push(item);
    });

    filtroPregunta.innerHTML = "";

    Object.keys(porGrupo).sort().forEach(function (grupo) {
      var optgroup = P.crear("optgroup", { label: grupo });
      porGrupo[grupo].forEach(function (item) {
        optgroup.appendChild(P.crear("option", { value: item.clave, texto: item.etiqueta }));
      });
      filtroPregunta.appendChild(optgroup);
    });

    var existe = lista.some(function (item) { return item.clave === estado.pregunta; });
    if (!existe) {
      estado.pregunta = lista.length ? lista[0].clave : "";
      estado.respuesta = "";
    }
    filtroPregunta.value = estado.pregunta;
    if (!lista.length) {
      filtroPregunta.appendChild(P.crear("option", { value: "", texto: "Sin preguntas disponibles" }));
    }
  }

  /* =========================================================
     Estadísticas de la pregunta
     ========================================================= */
  function pintarEstadisticas() {
    var pregunta = preguntaActual();

    if (!pregunta) {
      notaPregunta.textContent = "";
      barrasPregunta.innerHTML = "";
      return;
    }

    if (pregunta.abierta) {
      notaPregunta.textContent = "Pregunta de respuesta abierta: consulta el contenido en «respuestas por persona».";
      barrasPregunta.innerHTML = "";
      return;
    }

    var filas = filasFiltradas(true);
    var valores = [];
    filas.forEach(function (fila) {
      aLista(fila[pregunta.clave]).forEach(function (valor) { valores.push(valor); });
    });

    var conteo = contar(valores);
    var total = valores.length;

    notaPregunta.textContent = filas.length + (filas.length === 1 ? " respuesta" : " respuestas") +
      " en el filtro actual · " + total + " valores contabilizados. Haz clic en una barra para filtrar.";

    P.barras(barrasPregunta, conteo, total || 1, function (valor) {
      estado.respuesta = estado.respuesta === valor ? "" : valor;
      pintarEstadisticas();
      pintarTabla();
    }, estado.respuesta);
  }

  /* =========================================================
     Tabla
     ========================================================= */
  function columnasTabla() {
    if (estado.pestana === "diagnostico") {
      return [
        {
          titulo: "Sector",
          render: function (fila) {
            return P.pila(
              P.textoDe(P.valor(fila, ["sector"])),
              parroquiaDe(fila)
            );
          }
        },
        {
          titulo: "Perfil",
          render: function (fila) {
            return P.pila(
              P.textoDe(P.valor(fila, ["edad"])),
              P.textoDe(P.valor(fila, ["ocupacion"]))
            );
          }
        },
        {
          titulo: "Calidad de vida",
          render: function (fila) { return P.textoDe(P.valor(fila, ["calidad_vida"])); }
        },
        {
          titulo: "Prioridad principal",
          render: function (fila) {
            var prioridades = aLista(P.valor(fila, ["prioridades"]));
            return prioridades[0] || "—";
          }
        },
        { titulo: "Fecha", render: function (fila) { return P.fechaDe(fila); } }
      ];
    }

    return [
      {
        titulo: "Enlace comunitario",
        render: function (fila) {
          return P.pila(
            P.textoDe(P.valor(fila, ["enlace_nombre"])),
            P.textoDe(P.valor(fila, ["enlace_cedula"]))
          );
        }
      },
      {
        titulo: "Sector",
        render: function (fila) {
          return P.pila(
            P.textoDe(P.valor(fila, ["sector"])),
            parroquiaDe(fila)
          );
        }
      },
      {
        titulo: "Familias",
        render: function (fila) { return P.textoDe(P.valor(fila, ["cantidad_familias"])); }
      },
      {
        titulo: "Contacto",
        render: function (fila) { return P.textoDe(P.valor(fila, ["enlace_telefono"])); }
      },
      {
        titulo: "Ejes de apoyo",
        render: function (fila) { return P.chipsDe(aLista(P.valor(fila, ["ejes_apoyo"]))); }
      },
      { titulo: "Fecha", render: function (fila) { return P.fechaDe(fila); } }
    ];
  }

  function pintarTabla() {
    var filas = filasFiltradas();
    var pregunta = preguntaActual();
    var partes = [];

    if (estado.parroquia) partes.push("parroquia: " + estado.parroquia);
    if (estado.respuesta) partes.push("respuesta: " + estado.respuesta);
    if (estado.busqueda) partes.push("búsqueda: “" + estado.busqueda + "”");

    resumen.textContent = filas.length + (filas.length === 1 ? " respuesta" : " respuestas") +
      (partes.length ? " · " + partes.join(" · ") : "");

    tituloTabla.textContent = estado.pestana === "diagnostico"
      ? "Respuestas por persona · Diagnóstico comunitario"
      : "Respuestas por persona · Postulaciones sectoriales";

    if (pregunta && estado.respuesta) {
      tituloTabla.textContent += " · " + pregunta.etiqueta + ": " + estado.respuesta;
    }

    P.tabla(contenedorTabla, {
      filas: filas,
      vacio: "No hay respuestas que coincidan con los filtros aplicados.",
      onFila: abrirDetalle,
      acciones: function (fila) {
        return P.botonesRegistro(fila, { editar: editarRegistro, eliminar: eliminarRegistro });
      },
      columnas: columnasTabla()
    });
  }

  /* =========================================================
     Detalle de una respuesta
     ========================================================= */
  function abrirDetalle(fila) {
    var contenedor = P.crear("div");
    var grupos = Object.create(null);

    Object.keys(fila).forEach(function (clave) {
      if (P.sinPrefijo(clave) === "id") return;
      var texto = P.textoDe(fila[clave]);
      if (!texto) return;
      var grupo = grupoDe(clave);
      if (!grupos[grupo]) grupos[grupo] = { orden: [], valores: Object.create(null) };
      grupos[grupo].orden.push(clave);
      grupos[grupo].valores[clave] = texto;
    });

    Object.keys(grupos).sort().forEach(function (nombreGrupo) {
      var bloque = P.crear("div", { clase: "detalle-grupo" }, [
        P.crear("h3", { texto: nombreGrupo })
      ]);
      var lista = P.crear("dl", { clase: "detalle-lista" });

      grupos[nombreGrupo].orden.forEach(function (clave) {
        lista.appendChild(P.crear("dt", { texto: P.etiqueta(clave) }));
        lista.appendChild(P.crear("dd", { texto: grupos[nombreGrupo].valores[clave] }));
      });

      bloque.appendChild(lista);
      contenedor.appendChild(bloque);
    });

    P.modal({
      titulo: nombrePersona(fila),
      subtitulo: (parroquiaDe(fila) || "Sin parroquia") + " · " + (P.fechaDe(fila) || "sin fecha"),
      contenido: contenedor,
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
        }
      ]
    });
  }

  /* =========================================================
     Edición y eliminación de respuestas
     ========================================================= */
  function reemplazarRegistro(nueva) {
    var nombre = estado.pestana;
    var id = P.idDe(nueva);
    cache[nombre] = (cache[nombre] || []).map(function (fila) {
      return P.idDe(fila) === id ? nueva : fila;
    });
    preguntasPorTabla[nombre] = calcularPreguntas(cache[nombre]);
    refrescarVista();
  }

  function quitarRegistro(eliminada) {
    var nombre = estado.pestana;
    var id = P.idDe(eliminada);
    cache[nombre] = (cache[nombre] || []).filter(function (fila) {
      return P.idDe(fila) !== id;
    });
    preguntasPorTabla[nombre] = calcularPreguntas(cache[nombre]);
    refrescarVista();
  }

  function editarRegistro(fila) {
    P.editarRegistro(TABLAS[estado.pestana], fila, reemplazarRegistro, nombrePersona(fila));
  }

  function eliminarRegistro(fila) {
    P.eliminarRegistro(TABLAS[estado.pestana], fila, quitarRegistro, nombrePersona(fila));
  }

  /* =========================================================
     Pestañas
     ========================================================= */
  function marcarPestana() {
    pestanas.querySelectorAll("[data-pestana]").forEach(function (boton) {
      var activo = boton.dataset.pestana === estado.pestana;
      boton.setAttribute("aria-selected", String(activo));
    });
  }

  function cargarPestana(nombre) {
    estado.pestana = nombre;
    estado.respuesta = "";
    estado.grupo = "";
    estado.pregunta = "";
    marcarPestana();

    if (cache[nombre]) {
      refrescarVista();
      return;
    }

    metricas.hidden = true;
    tarjetaFiltros.hidden = true;
    tarjetaTabla.hidden = true;
    if (cargando) {
      cargando.hidden = false;
      cargando.textContent = "Cargando respuestas…";
    }

    P.cargarTabla(TABLAS[nombre])
      .then(function (filas) {
        cache[nombre] = filas;
        preguntasPorTabla[nombre] = calcularPreguntas(filas);
        if (cargando) cargando.hidden = true;
        refrescarVista();
      })
      .catch(function (err) {
        if (cargando) cargando.hidden = true;
        P.errorFatal(err);
      });
  }

  function refrescarVista() {
    var filas = registrosActuales();

    if (cargando) cargando.hidden = true;

    if (!filas.length) {
      metricas.hidden = true;
      tarjetaFiltros.hidden = true;
      tarjetaTabla.hidden = true;
      P.aviso(document.querySelector("[data-error-panel]"), null,
        "Todavía no hay respuestas registradas en este formulario.");
      return;
    }

    P.aviso(document.querySelector("[data-error-panel]"), null, "");
    pintarMetricas();
    llenarParroquias();
    llenarGrupos();
    llenarPreguntas();
    pintarEstadisticas();
    pintarTabla();
    tarjetaFiltros.hidden = false;
    tarjetaTabla.hidden = false;
  }

  /* =========================================================
     Eventos
     ========================================================= */
  pestanas.querySelectorAll("[data-pestana]").forEach(function (boton) {
    boton.addEventListener("click", function () {
      if (boton.dataset.pestana === estado.pestana) return;
      estado.busqueda = "";
      estado.parroquia = "";
      buscador.value = "";
      cargarPestana(boton.dataset.pestana);
    });
  });

  buscador.addEventListener("input", P.debounce(function () {
    estado.busqueda = buscador.value.trim();
    pintarEstadisticas();
    pintarTabla();
  }, 200));

  filtroParroquia.addEventListener("change", function () {
    estado.parroquia = filtroParroquia.value;
    pintarEstadisticas();
    pintarTabla();
  });

  filtroGrupo.addEventListener("change", function () {
    estado.grupo = filtroGrupo.value;
    estado.pregunta = "";
    estado.respuesta = "";
    llenarPreguntas();
    pintarEstadisticas();
    pintarTabla();
  });

  filtroPregunta.addEventListener("change", function () {
    estado.pregunta = filtroPregunta.value;
    estado.respuesta = "";
    pintarEstadisticas();
    pintarTabla();
  });

  btnLimpiar.addEventListener("click", function () {
    estado.busqueda = "";
    estado.parroquia = "";
    estado.grupo = "";
    estado.pregunta = "";
    estado.respuesta = "";
    buscador.value = "";
    llenarParroquias();
    llenarGrupos();
    llenarPreguntas();
    pintarEstadisticas();
    pintarTabla();
  });

  /* =========================================================
     Arranque
     ========================================================= */
  P.iniciar()
    .then(function () {
      pestanas.hidden = false;
      cargarPestana("diagnostico");
    })
    .catch(function (err) {
      if (cargando) cargando.hidden = true;
      P.errorFatal(err);
    });
})();
