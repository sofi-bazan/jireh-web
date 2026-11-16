---
inclusion: always
---

# Producto — Jireh Regalería (steering)

## Qué es
E-commerce de catálogo para **Jireh Regalería**, emprendimiento familiar de artículos cristianos y
regalería (Gran Mendoza y Tunuyán). El sitio **no cobra**: el cliente arma una lista y la envía
por **WhatsApp** con un mensaje estructurado. La propietaria (Marisa López) administra el
catálogo sola desde un panel protegido.

## Usuarios
| Actor | Qué necesita |
|---|---|
| Visitante / cliente | Ver catálogo, filtrar por categoría, buscar, armar pedido y mandarlo por WhatsApp. |
| Propietaria (admin único) | Alta/edición/baja de productos y categorías, subir fotos, marcar disponible/agotado, cambiar número de WhatsApp. Cargar un producto en ≤ 5 min sin ayuda (O5). |

## Objetivos que el backend debe sostener (Etapa 3)
- **O5**: ≥ 40 productos publicados; carga de un producto nuevo en ≤ 5 min.
- **O4**: pedidos completos y estructurados (el mensaje lo arma el frontend con datos del backend).
- **O3**: tiempo de carga razonable en celular → respuestas chicas, sin paginación innecesaria (~40 productos).

## Fuera de alcance (NO implementar sin una spec nueva aprobada)
- Pasarela de pagos, cálculo de envíos, app nativa.
- **Registro de clientes, cuentas o historial de compras** (Ley 25.326: el sitio no guarda datos personales de compradores).
- Inventario numérico (solo `available: true/false`), facturación.
- Múltiples administradores o roles.

> Si una tarea requiere algo de esta lista, el agente debe **detenerse y proponer una spec**, no implementarlo.
