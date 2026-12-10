# Contract: Browser Events

**Feature**: [../spec.md](../spec.md) | **Version**: 1.0.0

Events are `CustomEvent`s dispatched on `window`. Names follow `print3d:<domain>:<action>`.
Payloads are plain, serializable objects. Incompatible payload changes require a new event
name (e.g. `print3d:catalog:model-selected.v2`) while the old one keeps being emitted until all
listeners have migrated (Constitution II).

## `print3d:catalog:model-selected`

| Item       | Value                                   |
|------------|-----------------------------------------|
| Emitter    | `print3d_catalog` (`./Catalog`)         |
| Listeners  | `print3d_quote` (`./Quote`)             |
| When       | A customer clicks a model card          |
| Delivery   | Fire-and-forget; no acknowledgement     |

### Payload (`event.detail`)

```ts
/** Contract: specs/001-3d-print-quote/contracts/events.md */
export type ModelSelectedDetail = {
  modelId: string;           // e.g. "desk-organizer"
  modelName: string;         // e.g. "Desk Organizer"
  weightGrams: number;       // > 0
  printHours: number;        // > 0
  suggestedMaterial: string; // material id, e.g. "pla" | "petg" | "resin"
};

export const MODEL_SELECTED_EVENT = 'print3d:catalog:model-selected';
```

### Example

```ts
window.dispatchEvent(
  new CustomEvent<ModelSelectedDetail>(MODEL_SELECTED_EVENT, {
    detail: {
      modelId: 'desk-organizer',
      modelName: 'Desk Organizer',
      weightGrams: 120,
      printHours: 6,
      suggestedMaterial: 'pla',
    },
  }),
);
```

### Listener rules

- The listener MUST remove its handler on unmount.
- The listener MUST ignore events whose payload is missing required fields or has non-positive
  numbers.
- If `suggestedMaterial` is not a material the listener knows (e.g. a newer catalog suggests a
  material the quote does not sell yet), the listener MUST apply weight, print time and model
  name and keep the currently selected material. This keeps old listeners compatible with newer
  emitters.
