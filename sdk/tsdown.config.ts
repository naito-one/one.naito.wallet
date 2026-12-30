import { defineConfig } from 'tsdown'
import { alias, define } from './config.ts'

export default defineConfig({
  entry: ['src/index.ts', 'src/statement.ts'],
  platform: 'node',
  target: 'node22',
  dts: true,
  alias,
  define,
})
