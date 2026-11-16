@AGENTS.md

## Específico de Claude Code
- Los hooks de `.claude/settings.json` corren `npm run trace` y los tests después de cada edición en
  `server/`, `tests/` o `.kiro/specs/`. Si un hook falla, arreglá eso antes de seguir.
- Para tareas grandes, usá un subagente revisor que lea solo la spec y el diff (no tu razonamiento)
  y verifique que cada `REQ-x.y` tocado tenga test.
