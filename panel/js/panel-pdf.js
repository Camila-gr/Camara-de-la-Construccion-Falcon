/* =========================================================
   Panel Administrador — Generación de PDF
   Usa jsPDF + jspdf-autotable (cargados desde CDN fijo)
   ========================================================= */
(function (global) {
  "use strict";

  var AZUL = [44, 59, 77];
  var TERRACOTA = [163, 81, 57];
  var CREMA = [238, 233, 223];
  var GRIS = [91, 99, 109];

  var NOMBRE_ENTIDAD = "Cámara de la Construcción del Edo. Falcón";
  var RIF_ENTIDAD = "RIF J-300488338";

  function disponible() {
    return Boolean(global.jspdf && global.jspdf.jsPDF);
  }

  function nuevo(orientacion) {
    if (!disponible()) throw new Error("La librería de PDF no está disponible.");
    return new global.jspdf.jsPDF({
      orientation: orientacion || "portrait",
      unit: "mm",
      format: "a4"
    });
  }

  function fechaLarga() {
    var meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio",
      "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    var hoy = new Date();
    return hoy.getDate() + " de " + meses[hoy.getMonth()] + " de " + hoy.getFullYear();
  }

  function cabecera(doc, titulo, subtitulo, meta) {
    var ancho = doc.internal.pageSize.getWidth();

    doc.setFillColor(AZUL[0], AZUL[1], AZUL[2]);
    doc.rect(0, 0, ancho, 30, "F");

    doc.setFillColor(TERRACOTA[0], TERRACOTA[1], TERRACOTA[2]);
    doc.rect(0, 30, ancho, 2, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(NOMBRE_ENTIDAD, 14, 12);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(255, 177, 98);
    doc.text(RIF_ENTIDAD + " · Punto Fijo, Estado Falcón", 14, 17.5);

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(titulo, 14, 26);

    var y = 40;
    doc.setTextColor(GRIS[0], GRIS[1], GRIS[2]);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    if (subtitulo) {
      doc.text(subtitulo, 14, y);
      y += 5;
    }

    var lineaMeta = [];
    if (meta) lineaMeta.push(meta);
    lineaMeta.push("Generado el " + fechaLarga());
    doc.setFontSize(8.5);
    doc.setTextColor(140, 140, 140);
    doc.text(lineaMeta.filter(Boolean).join(" · "), 14, y);

    doc.setTextColor(40, 40, 40);
    return y + 6;
  }

  function tabla(doc, columnas, filas, inicioY, opciones) {
    var opts = opciones || {};
    doc.autoTable({
      head: [columnas],
      body: filas,
      startY: inicioY,
      margin: { left: 14, right: 14, bottom: 20 },
      styles: {
        font: "helvetica",
        fontSize: opts.tamano || 8,
        cellPadding: 2.2,
        textColor: [50, 55, 62],
        lineColor: [220, 214, 201],
        lineWidth: 0.15,
        valign: "top"
      },
      headStyles: {
        fillColor: [238, 233, 223],
        textColor: AZUL,
        fontStyle: "bold",
        fontSize: opts.tamanoCabecera || 7.6,
        lineWidth: 0.15,
        lineColor: [201, 193, 177]
      },
      alternateRowStyles: { fillColor: [252, 250, 245] },
      columnStyles: opts.columnStyles || {},
      didDrawPage: function () {
        var alto = doc.internal.pageSize.getHeight();
        var ancho = doc.internal.pageSize.getWidth();
        doc.setDrawColor(220, 214, 201);
        doc.setLineWidth(0.2);
        doc.line(14, alto - 14, ancho - 14, alto - 14);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(150, 150, 150);
        doc.text(NOMBRE_ENTIDAD + " · Documento interno", 14, alto - 9);
        doc.text("Página " + doc.internal.getNumberOfPages(), ancho - 14, alto - 9, { align: "right" });
      }
    });
  }

  function textoLibre(doc, titulo, parrafos, inicioY) {
    var y = inicioY;
    var ancho = doc.internal.pageSize.getWidth() - 28;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(TERRACOTA[0], TERRACOTA[1], TERRACOTA[2]);
    doc.text(titulo, 14, y);
    y += 5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(60, 66, 74);

    parrafos.forEach(function (parrafo) {
      var lineas = doc.splitTextToSize(parrafo, ancho);
      doc.text(lineas, 14, y);
      y += lineas.length * 4 + 2;
    });

    return y + 2;
  }

  function bloqueDatos(doc, pares, inicioY) {
    var y = inicioY;
    var ancho = doc.internal.pageSize.getWidth() - 28;

    doc.autoTable({
      body: pares,
      startY: inicioY,
      margin: { left: 14, right: 14 },
      theme: "plain",
      styles: {
        font: "helvetica",
        fontSize: 8.5,
        cellPadding: 2,
        textColor: [60, 66, 74],
        lineColor: [235, 230, 220],
        lineWidth: 0.1
      },
      columnStyles: {
        0: { fontStyle: "bold", cellWidth: 48, textColor: AZUL },
        1: { cellWidth: "auto" }
      }
    });

    y = doc.lastAutoTable ? doc.lastAutoTable.finalY : y;
    var lineas = doc.splitTextToSize(" ", ancho);
    return y + (lineas.length > 0 ? 4 : 4);
  }

  function limpiarNombre(texto) {
    return String(texto || "documento")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9\-_]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "documento";
  }

  function guardar(doc, nombreArchivo) {
    var hoy = new Date().toISOString().slice(0, 10);
    doc.save(limpiarNombre(nombreArchivo) + "-" + hoy + ".pdf");
  }

  global.PanelPDF = {
    disponible: disponible,
    nuevo: nuevo,
    cabecera: cabecera,
    tabla: tabla,
    textoLibre: textoLibre,
    bloqueDatos: bloqueDatos,
    guardar: guardar,
    fechaLarga: fechaLarga,
    NOMBRE_ENTIDAD: NOMBRE_ENTIDAD,
    RIF_ENTIDAD: RIF_ENTIDAD
  };
})(window);
