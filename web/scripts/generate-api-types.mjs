#!/usr/bin/env node
// web/scripts/generate-api-types.mjs
import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const SWAGGER_PATH = resolve(ROOT, '../api/swagger/v1/swagger.yaml')
const OUT_DIR = resolve(ROOT, 'src/api/generated')
const OUT_FILE = resolve(OUT_DIR, 'schema.ts')

const STUB = `
export interface paths {}
export interface webhooks {}
export interface components {
  schemas: {};
  responses: {};
  parameters: {};
  requestBodies: {};
}
export interface operations {}
`

mkdirSync(OUT_DIR, { recursive: true })

if (!existsSync(SWAGGER_PATH)) {
  console.warn(`[api:types] Swagger not found at ${SWAGGER_PATH}. Writing stub to ${OUT_FILE}`)
  writeFileSync(OUT_FILE, STUB, 'utf8')
  process.exit(0)
}

try {
  if (existsSync(OUT_FILE)) rmSync(OUT_FILE)

  execSync(`npx openapi-typescript "${SWAGGER_PATH}" -o "${OUT_FILE}"`, {
    stdio: 'inherit',
    cwd: ROOT,
  })
  console.log(`[api:types] Generated ${OUT_FILE}`)
} catch (err) {
  console.error('[api:types] openapi-typescript failed. Writing stub so the build still works.')
  writeFileSync(OUT_FILE, STUB, 'utf8')
  process.exit(0)
}
