// Purpose: bundle the standalone visual-editing entry for the Studio preview.
// Target: reads scripts/preview/visual-editing-entry.js, writes public/_studio-preview/visual-editing.js.
// Side effects: only that one output file (git-ignored). Run via `npm run preview:bundle`.
import { rolldown } from 'rolldown'

const bundle = await rolldown({
  input: 'scripts/preview/visual-editing-entry.js',
  platform: 'browser',
  transform: { define: { 'process.env.NODE_ENV': JSON.stringify('production') } },
  moduleTypes: { '.css': 'empty' },
})
await bundle.write({
  file: 'public/_studio-preview/visual-editing.js',
  format: 'esm',
  minify: true,
  inlineDynamicImports: true,
})
await bundle.close()
console.log('wrote public/_studio-preview/visual-editing.js')
