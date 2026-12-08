import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  // Biome (bun fmt) self-closes void elements; align ESLint with it.
  {
    rules: {
      'vue/html-self-closing': 'off'
    }
  }
)
