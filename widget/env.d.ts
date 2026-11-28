/** Vite `?inline` CSS imports resolve to the compiled CSS text. */
declare module "*.css?inline" {
  const css: string;
  export default css;
}
