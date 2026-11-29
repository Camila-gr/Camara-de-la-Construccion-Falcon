/* Archivo temporal de prueba: simula Supabase. Se elimina al terminar. */
(function () {
  var filas = [
    {
      id: "11111111-1111-1111-1111-111111111111",
      categoria: "Empresa",
      nombre: "Constructora Falcón C.A.",
      cedula: "J-12345678-9",
      rif: "J-12345678-9",
      correo: "contacto@falcon.test",
      telefono: "+58 412 000 0000",
      direccion: "Calle 20, Coro",
      registro_mercantil: "Tomado bajo el N° 12",
      extra_info: ["Servicios", "Obras civiles"],
      creado_en: "2026-01-15T10:30:00Z"
    },
    {
      id: "22222222-2222-2222-2222-222222222222",
      categoria: "Profesional",
      nombres: "María",
      apellidos: "Pérez",
      cedula: "V-12345678",
      correo: "maria@test.com",
      profesion: "Ingeniera civil",
      creado_en: "2026-02-02T08:00:00Z"
    }
  ];

  function constructor(tabla) {
    var ctx = { tabla: tabla, op: null, filtros: [] };
    var api = {
      select: function () { if (!ctx.op) ctx.op = "select"; return api; },
      range: function () { return Promise.resolve({ data: filas, error: null }); },
      eq: function (clave, valor) { ctx.filtros.push([clave, valor]); return api; },
      limit: function () {
        return Promise.resolve({
          data: [{ user_id: "u1", nombre: "Admin de prueba", correo: "admin@test.com" }],
          error: null
        });
      },
      update: function (patch) { ctx.op = "update"; ctx.patch = patch; return api; },
      "delete": function () { ctx.op = "delete"; return api; },
      then: function (ok, fail) {
        var res = { data: [], error: null };
        if (ctx.op === "update") res.data = [Object.assign({}, filas[0], ctx.patch)];
        else if (ctx.op === "delete") res.data = [{ id: ctx.filtros[0] ? ctx.filtros[0][1] : "" }];
        else res.data = filas;
        window.__mockUltimaLlamada = {
          tabla: tabla, op: ctx.op, patch: ctx.patch || null, filtros: ctx.filtros
        };
        return Promise.resolve(res).then(ok, fail);
      }
    };
    return api;
  }

  var cliente = {
    from: constructor,
    auth: {
      getSession: function () {
        return Promise.resolve({
          data: { session: { user: { id: "u1", email: "admin@test.com" } } }
        });
      },
      signOut: function () { return Promise.resolve({ error: null }); }
    }
  };

  window.supabase = { createClient: function () { return cliente; } };
  console.log("MOCK activo");
})();
