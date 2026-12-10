# Contract: Exposed Modules

**Feature**: [../spec.md](../spec.md) | **Version**: 1.0.0

Module Federation modules that remotes expose and the host consumes. Changing a module's
props or behavior in an incompatible way requires a new module path (e.g. `./QuoteV2`)
(Constitution II).

## `print3d_catalog/Catalog`

| Item          | Value                                                        |
|---------------|--------------------------------------------------------------|
| Remote name   | `print3d_catalog` (package `print3d-catalog`, dev port 3002) |
| Exposed path  | `./Catalog`                                                  |
| Export        | `default` — React component                                  |
| Props         | none                                                         |
| Emits         | `print3d:catalog:model-selected` ([events.md](./events.md))  |
| Listens       | nothing                                                      |
| Renders       | Category filter, 6 model cards, selected-card highlight, version badge `catalog v<version>` |
| CSS           | Classes prefixed `p3d-catalog-`; no global selectors         |

## `print3d_quote/Quote`

| Item          | Value                                                        |
|---------------|--------------------------------------------------------------|
| Remote name   | `print3d_quote` (package `print3d-quote`, dev port 3001)     |
| Exposed path  | `./Quote`                                                    |
| Export        | `default` — React component                                  |
| Props         | none                                                         |
| Emits         | nothing                                                      |
| Listens       | `print3d:catalog:model-selected` ([events.md](./events.md))  |
| Renders       | Inputs (weight, print time, material, quantity), validation messages, quote subject, price breakdown, version badge `quote v<version>` |
| CSS           | Classes prefixed `p3d-quote-`; no global selectors           |

## Host typing

The host declares these modules in `host/src/remotes.d.ts`:

```ts
declare module 'print3d_catalog/Catalog' {
  const Catalog: React.ComponentType;
  export default Catalog;
}
declare module 'print3d_quote/Quote' {
  const Quote: React.ComponentType;
  export default Quote;
}
```

## Host obligations

- Load each module lazily, inside its own `Suspense` fallback and error boundary.
- Never pass business data to remotes and never read their internal state.
