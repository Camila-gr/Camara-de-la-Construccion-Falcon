/* Panel Administrador — Inicio de sesión */
(function () {
  "use strict";

  var sb = window.PANEL_SUPABASE;
  var form = document.getElementById("form-acceso");
  var aviso = document.getElementById("acceso-aviso");
  var boton = document.getElementById("acceso-enviar");
  var campoCorreo = document.getElementById("acceso-correo");
  var campoClave = document.getElementById("acceso-clave");
  var botonOjo = document.getElementById("acceso-clave-ver");

  /* Botón del ojo: muestra u oculta la contraseña que se está escribiendo */
  if (campoClave && botonOjo) {
    var iconosOjo = botonOjo.querySelectorAll(".campo__ojo-icono");

    botonOjo.addEventListener("click", function () {
      var mostrar = campoClave.type === "password";
      campoClave.type = mostrar ? "text" : "password";

      botonOjo.setAttribute("aria-pressed", mostrar ? "true" : "false");
      botonOjo.setAttribute("aria-label", mostrar ? "Ocultar contraseña" : "Mostrar contraseña");
      botonOjo.title = mostrar ? "Ocultar contraseña" : "Mostrar contraseña";

      for (var i = 0; i < iconosOjo.length; i++) {
        iconosOjo[i].hidden = iconosOjo[i].getAttribute("data-ojo") === (mostrar ? "cerrado" : "abierto");
      }

      /* El cursor se queda al final para seguir escribiendo */
      campoClave.focus();
      var largo = campoClave.value.length;
      if (campoClave.setSelectionRange) campoClave.setSelectionRange(largo, largo);
    });
  }

  if (!sb || !form) {
    if (aviso) {
      aviso.hidden = false;
      aviso.textContent = "No se pudo cargar la configuración de Supabase. Ejecuta «npm run build» y recarga la página.";
    }
    return;
  }

  function mostrarAviso(mensaje) {
    if (!aviso) return;
    if (!mensaje) {
      aviso.hidden = true;
      aviso.textContent = "";
      return;
    }
    aviso.hidden = false;
    aviso.textContent = mensaje;
  }

  function bloquear(estado) {
    if (!boton) return;
    boton.disabled = estado;
    boton.textContent = estado ? "Verificando…" : "Entrar al panel";
  }

  function mensajeDeError(err) {
    var codigo = err && (err.code || err.error_code || err.status);
    var texto = (err && (err.message || err.msg || err.error_description)) || "";

    if (String(codigo) === "invalid_credentials" || /invalid login credentials/i.test(texto)) {
      return "Correo o contraseña incorrectos. Verifica los datos e inténtalo de nuevo.";
    }
    if (String(codigo) === "email_not_confirmed" || /email not confirmed/i.test(texto)) {
      return "La cuenta todavía no está confirmada. Confírmala en Supabase (Authentication → Users).";
    }
    if (/rate limit|too many/i.test(texto)) {
      return "Demasiados intentos. Espera unos minutos antes de volver a intentarlo.";
    }
    if (/Failed to fetch|NetworkError/i.test(texto)) {
      return "No se pudo conectar con el servidor. Revisa tu conexión a internet.";
    }
    return "No se pudo iniciar sesión. Inténtalo de nuevo.";
  }

  var motivos = {
    sesion: "Inicia sesión para entrar al panel.",
    "no-autorizado": "Esa cuenta no tiene permisos de administrador. Solicita el acceso a la Cámara.",
    inactividad: "Tu sesión se cerró por inactividad. Vuelve a iniciar sesión."
  };

  var motivo = new URLSearchParams(window.location.search).get("motivo");
  if (motivo && motivos[motivo]) mostrarAviso(motivos[motivo]);

  /* Si ya hay sesión válida, se entra directo */
  sb.auth.getSession().then(function (res) {
    var sesion = res && res.data ? res.data.session : null;
    if (!sesion) return;

    sb.from("panel_admins")
      .select("user_id")
      .eq("user_id", sesion.user.id)
      .limit(1)
      .then(function (respuesta) {
        if (respuesta.error) return;
        if (respuesta.data && respuesta.data.length) {
          try { sessionStorage.removeItem("panel_ultima_actividad"); sessionStorage.removeItem("panel_oculto_desde"); } catch (e) {}
          window.location.replace("inicio.html");
        }
      });
  });

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();
    mostrarAviso("");

    var correo = (campoCorreo.value || "").trim().toLowerCase();
    var clave = campoClave.value || "";

    if (!correo || correo.indexOf("@") < 1) {
      mostrarAviso("Ingresa un correo electrónico válido.");
      campoCorreo.focus();
      return;
    }
    if (clave.length < 6) {
      mostrarAviso("La contraseña debe tener al menos 6 caracteres.");
      campoClave.focus();
      return;
    }

    bloquear(true);

    sb.auth
      .signInWithPassword({ email: correo, password: clave })
      .then(function (res) {
        if (res.error) throw res.error;
        var sesion = res.data && res.data.session;
        if (!sesion) throw new Error("SIN_SESION");

        return sb
          .from("panel_admins")
          .select("user_id")
          .eq("user_id", sesion.user.id)
          .limit(1)
          .then(function (respuesta) {
            if (respuesta.error) {
              return sb.auth.signOut().then(function () {
                throw new Error("SIN_TABLA_ADMIN");
              });
            }
            if (!respuesta.data || !respuesta.data.length) {
              return sb.auth.signOut().then(function () {
                throw new Error("NO_AUTORIZADO");
              });
            }
            try { sessionStorage.removeItem("panel_ultima_actividad"); sessionStorage.removeItem("panel_oculto_desde"); } catch (e) {}
            window.location.replace("inicio.html");
          });
      })
      .catch(function (err) {
        bloquear(false);
        if (err && err.message === "NO_AUTORIZADO") {
          mostrarAviso("La cuenta existe pero no está autorizada como administrador del panel.");
          return;
        }
        if (err && err.message === "SIN_TABLA_ADMIN") {
          mostrarAviso("La tabla de administradores no existe. Ejecuta el script panel/sql/panel-admin.sql en Supabase.");
          return;
        }
        mostrarAviso(mensajeDeError(err));
      });
  });
})();
