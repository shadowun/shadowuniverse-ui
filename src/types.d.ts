declare const __VERSION__: string;

declare module '*.css' { }
declare module '*.svg' {
    const src: string;
    export default src;
}