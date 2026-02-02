import wasm from "vite-plugin-wasm";

export default {
  assetsInclude: ['**/*.glb', '**/*.vert', '**/*.frag'],
  esbuild: {
    supported: {
      'top-level-await': true,
    },
  },
  plugins: [
    wasm(),
  ]
}
