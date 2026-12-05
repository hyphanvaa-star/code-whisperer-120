# Tool presentation
- Airport Info is injected through the tool-page shim; its scoped dialog uses shared theme tokens and authenticated catalogue endpoints, never operational calculators.
- Airport Info styles are all scoped under `#apDialog` with its own `ap-*` controls (no `header`/`footer`/`.btn` elements), because tool-wide element rules restyle them; large JSON imports are split client-side into batches so each request stays under the server limit.
