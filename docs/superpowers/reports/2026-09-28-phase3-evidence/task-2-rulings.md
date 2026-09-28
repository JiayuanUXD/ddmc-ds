# Task 2 — controller rulings carried in the dispatch (binding additions to task-2-brief.md)

1. E_EVENT_FIELD semantics: for every action bound under `on.<event>` of a block/template instance, each `$event` reference in that action's args is checked against the bound event's `payload`:
   - error if the event has no payload and the reference names a field;
   - error if the first segment is not a key of the payload zod shape;
   - error if a deeper segment walks into a field that is itself a ZodObject (unwrap optional/nullable/default) and the key is absent;
   - no error for a deeper segment under a non-object field (array/primitive/unknown); no error for bare `$event`.
   - The message is Chinese and lists the available fields (or says 该事件不带载荷). Add it to the README error table. Validator only; PageView runtime unchanged.
2. Typed block handlers (spec §3 row 1 second clause): `ctx.handler(event)` / `ctx.emit(event, payload)` derive types from the contract `events`:
   - an unknown name is a compile error;
   - a payload event takes `z.infer<payload>`;
   - a no-payload event gives `(() => void) | undefined`.
   - Use a second generic with TS 5 `const` type params; the contract files keep literal types via one consistent pattern across 8 blocks + 2 templates.
   - Registry collection types in packages/page must accept every concrete block without casts.
   - Add type-level tests (wrong name, wrong payload field, argument to a no-payload event). Runtime identical.
3. B2 gains `description?: string` on ContractEvent and ContractCallback. Parenthetical explanations Task 1 folded into labels move into `description`, leaving short display-name labels. Docs and manifest show description. shared-interfaces.md B2 is updated.
4. Docs tables: three blocks 参数 / 回调 (name, label, payload fields, description) / 事件 (same). Empty blocks are hidden. States show the Chinese label with the English name secondary. Keep the PropsTable style; existing Tailwind utilities only.
5. Manifest deterministic (stable key order); tests updated. It includes `source`, callbacks (payload JSON Schema), events (payload JSON Schema) and states with labels.
