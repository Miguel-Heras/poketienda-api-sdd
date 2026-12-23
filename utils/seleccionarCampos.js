// Copia solo los campos permitidos: descarta operadores de MongoDB ($inc, $set...) y campos internos
function seleccionarCampos(datos, camposPermitidos) {
  const seleccion = {};
  for (const campo of camposPermitidos) {
    if (datos[campo] !== undefined) {
      seleccion[campo] = datos[campo];
    }
  }
  return seleccion;
}

module.exports = seleccionarCampos;
