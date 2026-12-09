const fieldNames = ['name', 'email', 'phone', 'description'];

function readText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateFields(body, partial = false) {
  const fields = {};
  for (const name of fieldNames) {
    if (!partial || Object.hasOwn(body, name)) fields[name] = readText(body[name]);
  }

  if (!Object.keys(fields).length) return { error: 'Informe os dados que deseja atualizar.' };
  if (Object.values(fields).some((value) => !value)) {
    return { error: 'Preencha nome, e-mail, telefone e descrição.' };
  }
  if (fields.email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
    return { error: 'Informe um e-mail válido.' };
  }
  return { fields };
}

module.exports = { readText, validateFields };
