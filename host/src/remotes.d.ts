// Remote modules consumed by the host.
// Contract: specs/001-3d-print-quote/contracts/exposed-modules.md
declare module 'print3d_catalog/Catalog' {
  const Catalog: import('react').ComponentType;
  export default Catalog;
}

declare module 'print3d_quote/Quote' {
  const Quote: import('react').ComponentType;
  export default Quote;
}
