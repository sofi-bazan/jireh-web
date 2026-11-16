/** "Biblia de Promesas" → "biblia de promesas"; "Devoción" → "devocion". */
export function normalizeText(value = '') {
  return String(value)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Escapa caracteres especiales para usar texto del usuario dentro de un RegExp. (REQ-1.3) */
export function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
