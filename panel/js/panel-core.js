/* Panel Administrador — Núcleo compartido
   Sesión, acceso a datos, utilidades de interfaz y tablas. */
(function (global) {
  "use strict";

  var sb = global.PANEL_SUPABASE;
  var cfg = global.PANEL_CONFIG;

  /* Etiquetas legibles para las columnas de la base de datos
   (se aceptan tanto "campo" como "p_campo") */
  var ETIQUETAS = {
    id: "ID",
    creado_en: "Fecha de registro",
    created_at: "Fecha de registro",
    fecha_registro: "Fecha de registro",
    fecha: "Fecha",
    fecha_solicitud: "Fecha de solicitud",

    categoria: "Categoría",
    tipo_agremiado: "Categoría",
    tipo: "Tipo",
    nombre: "Nombre",
    nombres: "Nombres",
    apellidos: "Apellidos",
    nombre_completo: "Nombre y apellido",
    cedula: "Cédula",
    nacimiento: "Fecha de nacimiento",
    fecha_nacimiento: "Fecha de nacimiento",
    correo: "Correo",
    email: "Correo",
    rif: "RIF",
    registro_o_titulo: "Registro o título",
    registro_mercantil: "Registro mercantil",
    profesion: "Profesión",
    institucion: "Institución",
    anio_graduacion: "Año de graduación",
    extra_info: "Información adicional",

    direccion: "Dirección",
    telefono: "Teléfono",
    bachiller: "¿Bachiller?",
    serial_titulo: "Serial del título",
    anio_egreso: "Año de egreso",
    universitarios: "¿Estudios universitarios?",
    carrera: "Carrera",
    semestre: "Semestre",
    areas: "Áreas de formación técnica",
    areas_formacion: "Áreas de formación técnica",
    turno: "Turno",
    turnos: "Turno",
    modalidad: "Modalidad",

    parroquia: "Parroquia",
    sector: "Sector",
    edad: "Rango de edad",
    ocupacion: "Ocupación",
    ingresos: "Fuentes de ingreso",
    aportantes: "Aportantes del hogar",
    habitantes: "Habitantes del hogar",
    calidad_vida: "Calidad de vida",
    serv_agua: "Servicio: agua",
    serv_aseo: "Servicio: aseo urbano",
    serv_electricidad: "Servicio: electricidad",
    serv_vialidad: "Servicio: vialidad",
    serv_transporte: "Servicio: transporte",
    serv_seguridad: "Servicio: seguridad",
    serv_deporte: "Servicio: deporte",
    perfil_alcalde: "Perfil de alcalde",
    cualidades_lider: "Cualidades de líder",
    estilo_gestion: "Estilo de gestión",
    prioridades: "Prioridades",
    problema_grave: "Problema más grave",
    economia_iniciativa: "Iniciativa económica",
    juventud_proyectos: "Proyectos de juventud",
    via_participacion: "Vía de participación",
    propuesta_obra: "Propuesta de obra",

    cantidad_familias: "Cantidad de familias",
    enlace_nombre: "Nombre del enlace",
    enlace_cedula: "Cédula del enlace",
    enlace_telefono: "Teléfono del enlace",
    enlace_cargo: "Cargo del enlace",
    suplente_nombre: "Nombre del suplente",
    suplente_cedula: "Cédula del suplente",
    suplente_telefono: "Teléfono del suplente",
    ejes_apoyo: "Ejes de apoyo",
    descripcion_solicitud: "Descripción de la solicitud",
    voluntarios: "¿Cuenta con voluntarios?",
    voluntarios_cantidad: "Cantidad de voluntarios",
    espacio_fisico: "¿Espacio físico disponible?",
    espacio_cual: "Espacio disponible"
  };

  /* Claves que identifican a la persona; no se ofrecen como "pregunta" */
  var CLAVES_IDENTIDAD = [
    "id", "creado_en", "created_at", "fecha_registro", "fecha",
    "nombres", "apellidos", "nombre", "nombre_completo", "cedula",
    "correo", "email", "telefono", "nacimiento", "fecha_nacimiento",
    "direccion", "rif", "registro_o_titulo", "registro_mercantil"
  ];

  /* Utilidades básicas */
  function crear(tag, props, hijos) {
    var nodo = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (clave) {
        var valor = props[clave];
        if (valor === null || valor === undefined || valor === false) return;
        if (clave === "clase") nodo.className = valor;
        else if (clave === "texto") nodo.textContent = valor;
        else if (clave === "onclick") nodo.addEventListener("click", valor);
        else if (clave === "oninput") nodo.addEventListener("input", valor);
        else if (clave === "onchange") nodo.addEventListener("change", valor);
        else if (clave === "dataset") {
          Object.keys(valor).forEach(function (d) { nodo.dataset[d] = valor[d]; });
        } else if (valor === true) nodo.setAttribute(clave, "");
        else nodo.setAttribute(clave, valor);
      });
    }
    (hijos || []).forEach(function (hijo) {
      if (hijo === null || hijo === undefined || hijo === false) return;
      nodo.appendChild(typeof hijo === "string" || typeof hijo === "number"
        ? document.createTextNode(String(hijo))
        : hijo);
    });
    return nodo;
  }

  function sinPrefijo(clave) {
    return clave.indexOf("p_") === 0 ? clave.slice(2) : clave;
  }

  function titulizar(texto) {
    return String(texto)
      .replace(/_/g, " ")
      .replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }

  function etiqueta(clave) {
    var base = sinPrefijo(String(clave));
    return ETIQUETAS[base] || titulizar(base);
  }

  function existeClave(fila, clave) {
    return Object.prototype.hasOwnProperty.call(fila, clave);
  }

  function claveDe(fila, candidatas) {
    for (var i = 0; i < candidatas.length; i++) {
      var clave = candidatas[i];
      var alterna = clave.indexOf("p_") === 0 ? clave.slice(2) : "p_" + clave;
      if (existeClave(fila, clave)) return clave;
      if (existeClave(fila, alterna)) return alterna;
    }
    return null;
  }

  function valor(fila, candidatas) {
    if (!fila) return "";
    var clave = claveDe(fila, candidatas);
    var dato = clave ? fila[clave] : "";
    return dato === null || dato === undefined ? "" : dato;
  }

  function esVacio(dato) {
    if (dato === null || dato === undefined || dato === "") return true;
    if (Array.isArray(dato)) return dato.length === 0;
    if (typeof dato === "object") return Object.keys(dato).length === 0;
    return false;
  }

  function textoDe(dato) {
    if (esVacio(dato)) return "";
    if (Array.isArray(dato)) {
      return dato.map(function (item) { return textoDe(item); }).filter(Boolean).join(" · ");
    }
    if (typeof dato === "object") return JSON.stringify(dato);
    return String(dato);
  }

  function normalizar(texto) {
    return String(texto === null || texto === undefined ? "" : texto)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function formatearFecha(dato) {
    if (esVacio(dato)) return "";
    var texto = String(dato);
    var fecha = new Date(texto);
    if (isNaN(fecha.getTime())) return texto;
    var dd = ("0" + fecha.getDate()).slice(-2);
    var mm = ("0" + (fecha.getMonth() + 1)).slice(-2);
    var hh = ("0" + fecha.getHours()).slice(-2);
    var mi = ("0" + fecha.getMinutes()).slice(-2);
    var tieneHora = texto.indexOf("T") > -1 || /\d{2}:\d{2}/.test(texto);
    return dd + "/" + mm + "/" + fecha.getFullYear() + (tieneHora ? " " + hh + ":" + mi : "");
  }

  var CLAVES_FECHA = [
    "creado_en", "created_at", "fecha_registro", "fecha",
    "fecha_solicitud", "p_fecha_registro", "p_fecha_solicitud"
  ];

  function fechaDe(fila) {
    return formatearFecha(valor(fila, CLAVES_FECHA));
  }

  function idDe(fila) {
    return textoDe(valor(fila, ["id", "uuid", "registro_id"]));
  }

  function nombreDe(fila) {
    var nombre = textoDe(valor(fila, ["nombre_completo", "nombre"]));
    var nombres = textoDe(valor(fila, ["nombres"]));
    var apellidos = textoDe(valor(fila, ["apellidos"]));
    var completo = [nombres, apellidos].filter(Boolean).join(" ");
    return completo || nombre || "Sin nombre";
  }

  function pila(principal, secundario) {
    return crear("span", null, [
      crear("span", { clase: "celda-principal", texto: principal || "—" }),
      secundario ? crear("span", { clase: "celda-secundaria", texto: secundario }) : null
    ]);
  }

  function chipsDe(dato) {
    if (esVacio(dato)) return crear("span", { clase: "celda-secundaria", texto: "—" });
    var lista = Array.isArray(dato) ? dato : [dato];
    return crear("span", null, lista.map(function (item) {
      return crear("span", { clase: "etiqueta-dato", texto: textoDe(item) });
    }));
  }

  function buscarEnFila(fila, termino) {
    var buscado = normalizar(termino);
    if (!buscado) return true;
    var piezas = Object.keys(fila).map(function (clave) {
      return textoDe(fila[clave]);
    });
    return normalizar(piezas.join(" | ")).indexOf(buscado) > -1;
  }

  function debounce(fn, espera) {
    var t = null;
    return function () {
      var args = arguments;
      var self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, espera || 220);
    };
  }

  /* Mensajes */
  function errorAmigable(err) {
    var mensaje = (err && (err.message || err.error_description || err.msg)) || "";
    var codigo = err && (err.code || err.status || err.error_code);

    if (String(codigo) === "42501" || /permission denied/i.test(mensaje)) {
      return "La base de datos todavía no autoriza la lectura, edición o eliminación desde el panel. " +
        "Ejecuta el script panel/sql/panel-admin.sql en el SQL Editor de Supabase " +
        "y confirma que tu usuario esté registrado como administrador.";
    }
    if (/row-level security|violates row-level/i.test(mensaje)) {
      return "La base de datos no autoriza modificar ni eliminar este registro. " +
        "Vuelve a ejecutar panel/sql/panel-admin.sql en Supabase para habilitar " +
        "la edición y la eliminación de los administradores.";
    }
    if (String(codigo) === "PGRST205" || /could not find the table/i.test(mensaje)) {
      return "No se encontró la tabla esperada en la base de datos. Verifica el nombre de la tabla en Supabase.";
    }
    if (String(codigo) === "PGRST301" || /JWT|token/i.test(mensaje)) {
      return "Tu sesión expiró. Vuelve a iniciar sesión.";
    }
    if (String(codigo) === "SIN_RESPUESTA") {
      return "La base de datos no aplicó el cambio: tu cuenta no tiene permiso de edición o el registro ya no existe. " +
        "Ejecuta panel/sql/panel-admin.sql en el SQL Editor de Supabase y confirma tu usuario administrador.";
    }
    if (/Failed to fetch|NetworkError|network/i.test(mensaje)) {
      return "No se pudo conectar con la base de datos. Revisa tu conexión a internet y que la dirección del proyecto en Supabase sea la correcta.";
    }
    return mensaje || "Ocurrió un error inesperado al consultar los datos.";
  }

  function toast(mensaje, tipo) {
    var anterior = document.querySelector(".toast");
    if (anterior) anterior.remove();
    var nodo = crear("div", {
      clase: "toast" + (tipo === "error" ? " toast--error" : ""),
      texto: mensaje,
      role: "status"
    });
    document.body.appendChild(nodo);
    setTimeout(function () { nodo.remove(); }, 4200);
  }

  function aviso(contenedor, tipo, mensaje) {
    if (!contenedor) return;
    contenedor.innerHTML = "";
    if (!mensaje) { contenedor.hidden = true; return; }
    contenedor.hidden = false;
    contenedor.className = "aviso" + (tipo ? " aviso--" + tipo : "");
    contenedor.appendChild(crear("div", { texto: mensaje }));
  }

  /* Modal */
  function modal(opciones) {
    var previo = document.querySelector(".modal");
    if (previo) previo.remove();

    var caja = crear("div", { clase: "modal__caja", role: "dialog", "aria-modal": "true" }, [
      crear("div", { clase: "modal__cabecera" }, [
        crear("div", null, [
          crear("h2", { texto: opciones.titulo || "Detalle" }),
          opciones.subtitulo ? crear("p", { texto: opciones.subtitulo }) : null
        ]),
        crear("button", { clase: "modal__cerrar", type: "button", "aria-label": "Cerrar", texto: "×", onclick: cerrar })
      ]),
      crear("div", { clase: "modal__cuerpo" }, [opciones.contenido]),
      crear("div", { clase: "modal__acciones" }, (opciones.acciones || []).map(function (accion) {
        return crear("button", {
          type: "button",
          clase: "boton " + (accion.clase || "boton--claro"),
          texto: accion.texto,
          onclick: function () {
            if (accion.onClick) accion.onClick(cerrar);
            else cerrar();
          }
        });
      }).concat([
        crear("button", {
          type: "button",
          clase: "boton boton--fantasma",
          texto: "Cerrar",
          onclick: cerrar
        })
      ]))
    ]);

    var overlay = crear("div", {
      clase: "modal",
      onclick: function (e) { if (e.target === overlay) cerrar(); }
    }, [caja]);

    function alTeclear(e) {
      if (e.key === "Escape") cerrar();
    }

    function cerrar() {
      document.removeEventListener("keydown", alTeclear);
      overlay.remove();
      document.body.style.overflow = "";
    }

    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", alTeclear);
    var cerrarBtn = caja.querySelector(".modal__cerrar");
    if (cerrarBtn) cerrarBtn.focus();
    return cerrar;
  }

  /* Tabla con paginación progresiva */
  function tabla(contenedor, opciones) {
    if (!contenedor) return;
    contenedor.innerHTML = "";

    var filas = opciones.filas || [];
    var porPagina = opciones.porPagina || 25;
    var visibles = porPagina;
    var columnas = (opciones.columnas || []).slice();
    var hayAcciones = typeof opciones.acciones === "function";
    if (hayAcciones) columnas.push({ titulo: "Acciones", acciones: true });

    if (!filas.length) {
      contenedor.appendChild(crear("div", { clase: "tabla__vacio", texto: opciones.vacio || "No hay registros para mostrar." }));
      return;
    }

    function pintar() {
      contenedor.innerHTML = "";

      var thead = crear("thead", null, [
        crear("tr", null, columnas.map(function (col) {
          return crear("th", { texto: col.titulo, scope: "col" });
        }))
      ]);

      var tbody = crear("tbody", null, filas.slice(0, visibles).map(function (fila) {
        var tr = crear("tr", null, columnas.map(function (col) {
          if (col.acciones) {
            var celdaAcciones = crear("td", { clase: "celda-acciones" }, [
              crear("div", { clase: "acciones-fila" }, opciones.acciones(fila) || [])
            ]);
            celdaAcciones.addEventListener("click", function (e) { e.stopPropagation(); });
            celdaAcciones.addEventListener("keydown", function (e) { e.stopPropagation(); });
            return celdaAcciones;
          }
          var contenido = col.render ? col.render(fila) : textoDe(valor(fila, [col.clave]));
          var td = crear("td", null, []);
          if (col.titulo) td.dataset.label = col.titulo;
          if (contenido instanceof Node) td.appendChild(contenido);
          else td.textContent = contenido === null || contenido === undefined ? "" : String(contenido);
          return td;
        }));
        if (opciones.onFila) {
          tr.className = "fila--clicable";
          tr.tabIndex = 0;
          tr.addEventListener("click", function () { opciones.onFila(fila); });
          tr.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              opciones.onFila(fila);
            }
          });
        }
        return tr;
      }));

      contenedor.appendChild(crear("div", { clase: "tabla-envoltura" }, [
        crear("table", { clase: "tabla" }, [thead, tbody])
      ]));

      var pie = crear("div", { clase: "tabla__pie" }, [
        crear("span", {
          texto: "Mostrando " + Math.min(visibles, filas.length) + " de " + filas.length +
            (filas.length === 1 ? " registro" : " registros")
        })
      ]);

      if (filas.length > visibles) {
        pie.appendChild(crear("button", {
          type: "button",
          clase: "boton boton--claro boton--mini",
          texto: "Ver más registros",
          onclick: function () {
            visibles += porPagina;
            pintar();
          }
        }));
      }

      contenedor.appendChild(pie);
    }

    pintar();
  }

  /* Edición y eliminación de registros */
  var CLAVES_NO_EDITABLES = ["id", "uuid", "registro_id", "creado_en", "created_at"];

  function serializarCampo(dato) {
    if (esVacio(dato)) return "";
    if (Array.isArray(dato)) {
      return dato.map(function (item) { return textoDe(item); }).join("\n");
    }
    if (typeof dato === "object") {
      try { return JSON.stringify(dato, null, 2); } catch (e) { return ""; }
    }
    return String(dato);
  }

  function esFechaSimple(texto) {
    return /^\d{4}-\d{2}-\d{2}$/.test(texto);
  }

  function campoEditor(clave, dato) {
    var id = "editar-" + clave;
    var control;
    var tipo = "texto";

    if (Array.isArray(dato)) {
      tipo = "lista";
      control = crear("textarea", { id: id, rows: 3 });
      control.value = serializarCampo(dato);
    } else if (dato !== null && typeof dato === "object") {
      tipo = "json";
      control = crear("textarea", { id: id, rows: 5, spellcheck: "false" });
      control.value = serializarCampo(dato);
    } else if (typeof dato === "boolean") {
      tipo = "boolean";
      control = crear("select", { id: id }, [
        crear("option", { value: "true", texto: "Sí" }),
        crear("option", { value: "false", texto: "No" })
      ]);
      control.value = dato ? "true" : "false";
    } else if (typeof dato === "number") {
      tipo = "numero";
      control = crear("input", { id: id, type: "number", step: "any", inputmode: "decimal" });
      control.value = String(dato);
    } else if (esFechaSimple(serializarCampo(dato))) {
      tipo = "fecha";
      control = crear("input", { id: id, type: "date" });
      control.value = serializarCampo(dato);
    } else if (serializarCampo(dato).length > 70) {
      control = crear("textarea", { id: id, rows: 3 });
      control.value = serializarCampo(dato);
    } else {
      control = crear("input", { id: id, type: "text" });
      control.value = serializarCampo(dato);
    }

    control.dataset.tipo = tipo;
    control.dataset.clave = clave;
    control.dataset.etiqueta = etiqueta(clave);
    control.dataset.original = control.value;

    var ayuda = tipo === "lista" ? "Un valor por línea." :
      tipo === "json" ? "Estructura JSON." : "";

    return {
      control: control,
      nodo: crear("div", { clase: "campo" }, [
        crear("label", { for: id, texto: etiqueta(clave) }),
        control,
        ayuda ? crear("small", { clase: "form-editar__nota", texto: ayuda }) : null
      ])
    };
  }

  function convertirCampo(control) {
    var bruto = control.value;
    var tipo = control.dataset.tipo;

    if (tipo === "lista") {
      return bruto.split("\n").map(function (item) { return item.trim(); }).filter(Boolean);
    }
    if (tipo === "json") {
      if (!bruto.trim()) return null;
      try { return JSON.parse(bruto); }
      catch (e) {
        throw new Error("El campo «" + control.dataset.etiqueta + "» debe contener un JSON válido.");
      }
    }
    if (tipo === "boolean") return bruto === "true";
    if (tipo === "numero") return bruto === "" ? null : Number(bruto);
    if (tipo === "texto") return bruto === "" ? null : bruto;
    return bruto === "" ? null : bruto;
  }

  function claveIdDe(fila) {
    return claveDe(fila, ["id", "uuid", "registro_id"]);
  }

  function editarRegistro(tabla, fila, alGuardar, titulo) {
    var claveId = claveIdDe(fila);
    var id = claveId ? textoDe(fila[claveId]) : "";

    if (!sb) {
      toast("El cliente de Supabase no está disponible.", "error");
      return;
    }
    if (!id) {
      toast("Este registro no tiene identificador, no se puede editar.", "error");
      return;
    }

    var controles = [];
    var form = crear("form", { clase: "form-editar", novalidate: true });
    form.addEventListener("submit", function (e) { e.preventDefault(); });

    var avisoForm = crear("div", { clase: "aviso aviso--error", hidden: true });
    form.appendChild(avisoForm);

    Object.keys(fila).forEach(function (clave) {
      if (CLAVES_NO_EDITABLES.indexOf(sinPrefijo(clave)) > -1) return;
      var campo = campoEditor(clave, fila[clave]);
      controles.push(campo.control);
      form.appendChild(campo.nodo);
    });

    if (!controles.length) {
      toast("Este registro no tiene campos editables.", "error");
      return;
    }

    form.appendChild(crear("p", {
      clase: "form-editar__nota",
      texto: "Los cambios se guardan directamente en la base de datos del sitio."
    }));

    modal({
      titulo: "Editar registro",
      subtitulo: titulo || nombreDe(fila),
      contenido: form,
      acciones: [{
        texto: "Guardar cambios",
        clase: "boton--acento",
        onClick: function (cerrar) { guardar(cerrar); }
      }]
    });

    function guardar(cerrar) {
      var cambios = {};
      var error = null;

      controles.forEach(function (control) {
        if (control.value === control.dataset.original) return;
        try {
          cambios[control.dataset.clave] = convertirCampo(control);
        } catch (e) {
          error = e;
        }
      });

      if (error) {
        avisoForm.hidden = false;
        avisoForm.innerHTML = "";
        avisoForm.appendChild(crear("div", { texto: error.message }));
        return;
      }

      if (!Object.keys(cambios).length) {
        toast("No hay cambios para guardar.");
        cerrar();
        return;
      }

      var enviar = document.querySelector(".modal__acciones .boton--acento");
      if (enviar) { enviar.disabled = true; enviar.textContent = "Guardando…"; }

      sb.from(tabla).update(cambios).eq(claveId, id).select("*").then(function (res) {
        if (res.error) throw res.error;
        var actualizada = res.data && res.data[0];
        if (!actualizada) {
          var sinPermiso = new Error("La base de datos no devolvió el registro actualizado.");
          sinPermiso.code = "SIN_RESPUESTA";
          throw sinPermiso;
        }
        cerrar();
        toast("Registro actualizado correctamente.");
        if (alGuardar) alGuardar(actualizada || Object.assign({}, fila, cambios));
      }).catch(function (err) {
        if (enviar) { enviar.disabled = false; enviar.textContent = "Guardar cambios"; }
        avisoForm.hidden = false;
        avisoForm.innerHTML = "";
        avisoForm.appendChild(crear("div", { texto: errorAmigable(err) }));
        console.error(err);
      });
    }
  }

  function eliminarRegistro(tabla, fila, alEliminar, descripcion) {
    var claveId = claveIdDe(fila);
    var id = claveId ? textoDe(fila[claveId]) : "";

    if (!sb) {
      toast("El cliente de Supabase no está disponible.", "error");
      return;
    }
    if (!id) {
      toast("Este registro no tiene identificador, no se puede eliminar.", "error");
      return;
    }

    var cuerpo = crear("div", null, [
      crear("p", null, [
        document.createTextNode("Vas a eliminar definitivamente el registro de "),
        crear("strong", { texto: descripcion || nombreDe(fila) }),
        document.createTextNode(". Esta acción no se puede deshacer.")
      ]),
      crear("p", { clase: "celda-secundaria", texto: "Registro: " + id })
    ]);

    modal({
      titulo: "Eliminar registro",
      subtitulo: descripcion || nombreDe(fila),
      contenido: cuerpo,
      acciones: [{
        texto: "Eliminar definitivamente",
        clase: "boton--peligro",
        onClick: function (cerrar) {
          var boton = document.querySelector(".modal__acciones .boton--peligro");
          if (boton) { boton.disabled = true; boton.textContent = "Eliminando…"; }

          sb.from(tabla).delete().eq(claveId, id).select(claveId).then(function (res) {
            if (res.error) throw res.error;
            if (!res.data || !res.data.length) {
              var sinPermiso = new Error("La base de datos no devolvió el registro eliminado.");
              sinPermiso.code = "SIN_RESPUESTA";
              throw sinPermiso;
            }
            cerrar();
            toast("Registro eliminado.");
            if (alEliminar) alEliminar(fila);
          }).catch(function (err) {
            if (boton) { boton.disabled = false; boton.textContent = "Eliminar definitivamente"; }
            toast(errorAmigable(err), "error");
            console.error(err);
          });
        }
      }]
    });
  }

  function botonesRegistro(fila, manejadores) {
    if (!idDe(fila)) return [];

    return [
      crear("button", {
        type: "button",
        clase: "boton boton--fantasma boton--mini",
        texto: "Editar",
        "aria-label": "Editar " + nombreDe(fila),
        onclick: function () { manejadores.editar(fila); }
      }),
      crear("button", {
        type: "button",
        clase: "boton boton--peligro boton--mini",
        texto: "Eliminar",
        "aria-label": "Eliminar " + nombreDe(fila),
        onclick: function () { manejadores.eliminar(fila); }
      })
    ];
  }

  /* Barras de estadísticas */
  function barras(contenedor, datos, total, alSeleccionar, seleccionado) {
    if (!contenedor) return;
    contenedor.innerHTML = "";

    if (!datos || !datos.length) {
      contenedor.appendChild(crear("p", { clase: "lista-barras__vacio", texto: "Sin datos para mostrar." }));
      return;
    }

    var maximo = datos.reduce(function (max, item) {
      return Math.max(max, item.conteo);
    }, 0) || 1;

    var lista = crear("div", { clase: "lista-barras" });

    datos.forEach(function (item) {
      var porcentaje = total ? Math.round((item.conteo / total) * 100) : 0;
      var seleccionadoActivo = seleccionado !== undefined && seleccionado !== null && seleccionado === item.valor;
      var fila = crear("div", {
        clase: "barra-estadistica" + (alSeleccionar ? " barra-estadistica--clic" : ""),
        role: alSeleccionar ? "button" : null,
        tabindex: alSeleccionar ? "0" : null,
        "aria-pressed": alSeleccionar ? String(seleccionadoActivo) : null,
        onclick: alSeleccionar ? function () { alSeleccionar(item.valor); } : null
      }, [
        crear("div", { clase: "barra-estadistica__texto" }, [
          crear("strong", { texto: item.valor || "Sin respuesta" }),
          crear("span", { texto: item.conteo + " · " + porcentaje + "%" })
        ]),
        crear("div", { clase: "barra-estadistica__pista" }, [
          (function () {
            var relleno = crear("div", { clase: "barra-estadistica__relleno" });
            relleno.style.width = Math.max(2, Math.round((item.conteo / maximo) * 100)) + "%";
            return relleno;
          })()
        ])
      ]);
      lista.appendChild(fila);
    });

    contenedor.appendChild(lista);
  }

  /* Métricas */
  function metricas(contenedor, lista) {
    if (!contenedor) return;
    contenedor.innerHTML = "";
    lista.forEach(function (item) {
      contenedor.appendChild(crear("div", { clase: "metrica" + (item.color ? " metrica--" + item.color : "") }, [
        crear("div", { clase: "metrica__etiqueta", texto: item.etiqueta }),
        crear("div", { clase: "metrica__valor", texto: String(item.valor) }),
        item.nota ? crear("div", { clase: "metrica__nota", texto: item.nota }) : null
      ]));
    });
  }

  /* Acceso a datos */
  var PAGINA = 1000;
  var LIMITE_SEGURIDAD = 50000;

  function cargarTabla(nombreTabla) {
    var acumulado = [];
    var desde = 0;

    function traer() {
      return sb
        .from(nombreTabla)
        .select("*")
        .range(desde, desde + PAGINA - 1)
        .then(function (res) {
          if (res.error) throw res.error;
          var filas = res.data || [];
          acumulado = acumulado.concat(filas);
          if (filas.length < PAGINA || acumulado.length >= LIMITE_SEGURIDAD) {
            return acumulado;
          }
          desde += PAGINA;
          return traer();
        });
    }

    if (!sb) return Promise.reject(new Error("El cliente de Supabase no está disponible."));
    return traer();
  }

  /* Sesión */
  var sesionActual = null;

  function redirigirAcceso(motivo) {
    var destino = "index.html";
    if (motivo) destino += "?motivo=" + encodeURIComponent(motivo);
    window.location.replace(destino);
  }

  function verificarSesion() {
    if (!sb) return Promise.reject(new Error("El cliente de Supabase no está disponible."));

    return sb.auth.getSession().then(function (res) {
      var sesion = res && res.data ? res.data.session : null;
      if (!sesion) {
        redirigirAcceso("sesion");
        throw new Error("SIN_SESION");
      }
      return sb
        .from("panel_admins")
        .select("user_id, nombre, correo")
        .eq("user_id", sesion.user.id)
        .limit(1)
        .then(function (respuesta) {
          if (respuesta.error) throw respuesta.error;
          var fila = respuesta.data && respuesta.data[0];
          if (!fila) {
            return sb.auth.signOut().then(function () {
              redirigirAcceso("no-autorizado");
              throw new Error("NO_AUTORIZADO");
            });
          }
          sesionActual = sesion;
          sesion.admin = fila;
          return sesion;
        });
    });
  }

  function montarInterfaz(sesion) {
    document.querySelectorAll("[data-usuario-correo]").forEach(function (nodo) {
      nodo.textContent = (sesion.admin && sesion.admin.nombre) || sesion.user.email || "Administrador";
    });
    document.querySelectorAll("[data-usuario-email]").forEach(function (nodo) {
      nodo.textContent = sesion.user.email || "";
    });
    document.querySelectorAll("[data-cerrar-sesion]").forEach(function (boton) {
      boton.addEventListener("click", function () {
        boton.disabled = true;
        try { sessionStorage.removeItem("panel_ultima_actividad"); sessionStorage.removeItem("panel_oculto_desde"); } catch (e) {}
        sb.auth.signOut().then(function () {
          window.location.replace("index.html");
        });
      });
    });

    // Al salir hacia el sitio público desde el panel, se cierra la sesión.
    document.querySelectorAll("a[href*='..']").forEach(function (enlace) {
      enlace.addEventListener("click", function (e) {
        e.preventDefault();
        try { sessionStorage.removeItem("panel_ultima_actividad"); sessionStorage.removeItem("panel_oculto_desde"); } catch (err) {}
        sb.auth.signOut().then(function () {
          window.location.href = enlace.getAttribute("href");
        }).catch(function () {
          window.location.href = enlace.getAttribute("href");
        });
      });
    });

    var ruta = window.location.pathname.split("/").pop() || "inicio.html";
    document.querySelectorAll(".lateral__nav a").forEach(function (enlace) {
      var destino = (enlace.getAttribute("href") || "").split("/").pop();
      if (destino === ruta) enlace.setAttribute("aria-current", "page");
    });
  }

  /* Cierre de sesión automático por inactividad / segundo plano */
  var INACTIVIDAD_MAX_MS = 15 * 60 * 1000;
  var SEGUNDO_PLANO_MAX_MS = 5 * 60 * 1000;
  var REVISION_INACTIVIDAD_MS = 10 * 1000;

  var temporizadorInactividad = null;
  var cerrandoPorInactividad = false;

  function leerUltimaActividad() {
    try {
      var v = sessionStorage.getItem("panel_ultima_actividad");
      return v ? parseInt(v, 10) : null;
    } catch (e) { return null; }
  }
  function leerOcultoDesde() {
    try {
      var v = sessionStorage.getItem("panel_oculto_desde");
      return v ? parseInt(v, 10) : null;
    } catch (e) { return null; }
  }
  function guardarUltimaActividad(ts) {
    try { sessionStorage.setItem("panel_ultima_actividad", String(ts)); } catch (e) {}
  }
  function guardarOcultoDesde(ts) {
    try {
      if (ts === null || ts === undefined) sessionStorage.removeItem("panel_oculto_desde");
      else sessionStorage.setItem("panel_oculto_desde", String(ts));
    } catch (e) {}
  }

  function debeCerrarPorInactividad() {
    var ahora = Date.now();
    var oculto = leerOcultoDesde();
    if (oculto && (ahora - oculto >= SEGUNDO_PLANO_MAX_MS)) return true;
    var ultima = leerUltimaActividad();
    if (ultima && (ahora - ultima >= INACTIVIDAD_MAX_MS)) return true;
    return false;
  }

  function cerrarSesionPorInactividad(mensaje) {
    if (cerrandoPorInactividad) return;
    cerrandoPorInactividad = true;
    try { sessionStorage.removeItem("panel_ultima_actividad"); sessionStorage.removeItem("panel_oculto_desde"); } catch (e) {}
    if (sb) {
      sb.auth.signOut().then(function () {
        redirigirAcceso("inactividad");
      }).catch(function () {
        redirigirAcceso("inactividad");
      });
    } else {
      redirigirAcceso("inactividad");
    }
  }

  function iniciarControlInactividad() {
    guardarUltimaActividad(Date.now());
    guardarOcultoDesde(document.hidden ? Date.now() : null);

    var marcarActividad = function () {
      if (!document.hidden) guardarUltimaActividad(Date.now());
    };
    ["mousedown", "mousemove", "keydown", "scroll", "touchstart", "click", "input"]
      .forEach(function (ev) { document.addEventListener(ev, marcarActividad, { passive: true }); });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        guardarOcultoDesde(Date.now());
      } else {
        var oculto = leerOcultoDesde();
        var tiempoOculto = oculto ? Date.now() - oculto : 0;
        guardarOcultoDesde(null);
        if (tiempoOculto >= SEGUNDO_PLANO_MAX_MS) {
          cerrarSesionPorInactividad("Sesión cerrada: el panel estuvo en segundo plano demasiado tiempo.");
        } else {
          guardarUltimaActividad(Date.now());
        }
      }
    });

    if (temporizadorInactividad) clearInterval(temporizadorInactividad);
    temporizadorInactividad = setInterval(function () {
      var ahora = Date.now();
      if (document.hidden) {
        var oculto = leerOcultoDesde();
        if (oculto && (ahora - oculto >= SEGUNDO_PLANO_MAX_MS)) {
          cerrarSesionPorInactividad("Sesión cerrada: el panel estuvo en segundo plano demasiado tiempo.");
        }
      } else {
        var ultima = leerUltimaActividad();
        if (ultima && (ahora - ultima >= INACTIVIDAD_MAX_MS)) {
          cerrarSesionPorInactividad("Sesión cerrada por inactividad.");
        }
      }
    }, REVISION_INACTIVIDAD_MS);
  }

  function iniciar() {
    return verificarSesion().then(function (sesion) {
      if (debeCerrarPorInactividad()) {
        cerrandoPorInactividad = true;
        try { sessionStorage.removeItem("panel_ultima_actividad"); sessionStorage.removeItem("panel_oculto_desde"); } catch (e) {}
        return sb.auth.signOut().then(function () {
          redirigirAcceso("inactividad");
          throw new Error("INACTIVIDAD");
        }).catch(function () {
          redirigirAcceso("inactividad");
          throw new Error("INACTIVIDAD");
        });
      }
      montarInterfaz(sesion);
      iniciarControlInactividad();
      return sesion;
    });
  }

  /* Error fatal: se muestra en el contenedor indicado */
  function errorFatal(err, contenedor) {
    if (!err || err.message === "SIN_SESION" || err.message === "NO_AUTORIZADO" || err.message === "INACTIVIDAD") return;
    var destino = contenedor || document.querySelector("[data-error-panel]");
    if (destino) {
      destino.hidden = false;
      destino.className = "aviso aviso--error";
      destino.innerHTML = "";
      destino.appendChild(crear("div", null, [
        crear("strong", { texto: "No se pudieron cargar los datos. " }),
        document.createTextNode(errorAmigable(err))
      ]));
    }
    console.error(err);
  }

  global.Panel = {
    sb: sb,
    config: cfg,
    crear: crear,
    valor: valor,
    claveDe: claveDe,
    textoDe: textoDe,
    etiqueta: etiqueta,
    sinPrefijo: sinPrefijo,
    normalizar: normalizar,
    formatearFecha: formatearFecha,
    fechaDe: fechaDe,
    idDe: idDe,
    nombreDe: nombreDe,
    esVacio: esVacio,
    pila: pila,
    chipsDe: chipsDe,
    buscarEnFila: buscarEnFila,
    debounce: debounce,
    toast: toast,
    aviso: aviso,
    errorAmigable: errorAmigable,
    modal: modal,
    tabla: tabla,
    barras: barras,
    metricas: metricas,
    cargarTabla: cargarTabla,
    editarRegistro: editarRegistro,
    eliminarRegistro: eliminarRegistro,
    botonesRegistro: botonesRegistro,
    iniciar: iniciar,
    errorFatal: errorFatal,
    clavesIdentidad: CLAVES_IDENTIDAD,
    sesion: function () { return sesionActual; }
  };
})(window);
