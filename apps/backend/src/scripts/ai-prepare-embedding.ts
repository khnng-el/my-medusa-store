import { prepareE5Cache } from "../lib/ai/embeddings/e5-cache"
import { AiError } from "../lib/ai/errors"

async function main() {
  if (process.argv.slice(2).length) { throw new AiError("configuration") }
  console.log(JSON.stringify({ preparation: await prepareE5Cache(), inferenceCalls: 0 }))
}
main().catch((error) => {
  console.error(`E5 preparation failed: ${error instanceof AiError ? error.code : "configuration"}`)
  process.exitCode = 1
})
