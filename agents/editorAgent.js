import { createDeepAgent, FilesystemBackend } from 'deepagents'
import { cleanNamesMiddleware } from '../tools/cleanNamesMiddleware.js'
import { AIMessageChunk, ToolMessage } from '@langchain/core/messages'
import { styleText } from 'node:util'
import { checkServerSlots } from '../utils/checkServerSlots.js'
import { MemorySaver } from '@langchain/langgraph'
import { Wilson } from '../models/locals.js'
import readline from 'readline'

// Configurar la interfaz de lectura por consola
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
})

// Crear memoria para mantener entre sesiones
const checkpointer = new MemorySaver()

// Definir identificador de la sesión
let currentConfig = {
  configurable: {
    thread_id: `sesion-${Date.now()}`, // ID único basado en la marca de tiempo
  },
}

// Límites de contexto y umbrar de compactación
const MAX_CONTEXT_TOKENS = 8000
const COMPACTION_THRESHOLD = 0.9 * MAX_CONTEXT_TOKENS

// Crear agente usando el custom middleware
const agent = createDeepAgent({
  model: Wilson,
  checkpointer,
  backend: new FilesystemBackend({
    rootDir: '../cosas', //Ejemplo dentro del proyecto
    virtualMode: true,
  }),
  middleware: [cleanNamesMiddleware],
})

function askUser() {
  // Preguntar al usuario por consola
  rl.question('\n🕵️ Usuario:\n ----------- \n ', async (input) => {
    // Definición de comandos
    if (input.trim().toLowerCase() === '/bye') {
      console.log('\n🤖 Agente: \nHasta otra!')
      rl.close()
      process.exit(0)
    }

    // Invocar al agente y pasarle el input del usuario
    try {
      process.stdout.write('\n🤖 Agente: \n ----------- \n')

      const stream = await agent.stream(
        {
          messages: [{ role: 'user', content: input }],
        },
        {
          ...currentConfig,
          streamMode: 'messages',
        },
      )

      let isThinking = false

      for await (const [chunk] of stream) {
        // Extraer las respuestas de herramientas
        if (ToolMessage.isInstance(chunk)) {
          process.stdout.write(
            styleText(['blueBright', 'bold'], `\n\n🛠️ [Tool call]: `),
          )
          process.stdout.write(
            styleText(['blueBright', 'underline'], `${chunk.name}\n`),
          )
          process.stdout.write(styleText('cyanBright', '------------------\n'))
          process.stdout.write(
            styleText(['cyanBright', 'dim'], `${chunk.text}\n`),
          )
          process.stdout.write(
            styleText('cyanBright', '------------------\n\n'),
          )
          isThinking = false
        }

        // Extraer las respuestas del modelo
        if (AIMessageChunk.isInstance(chunk)) {
          const reasoningChain = chunk.additional_kwargs?.reasoning_content
          const text = chunk.text

          // Si hay un hilo de razonamiento, se mostrará bajo la etiqueta "Pensando"
          if (reasoningChain) {
            if (!isThinking) {
              process.stdout.write(
                styleText(['yellow', 'bold'], '💭 [Pensando]:\n'),
              )
              isThinking = true
            }
            process.stdout.write(styleText(['gray', 'dim'], reasoningChain))
          }

          // Extraer texto de respuesta final del modelo.
          if (text) {
            if (isThinking) {
              process.stdout.write(
                styleText(['greenBright', 'bold'], '\n\n💡 [Respuesta]:\n'),
              )

              isThinking = false
            }
            process.stdout.write(chunk.text)
          }
        }
      }

      console.log('\n')
    } catch (error) {
      console.error('Error al procesar la solicitud: ', error)
    }

    // Volver a preguntar al usuario para mantener la interacción
    askUser()
  })
}

// Iniciar la interacción con el usuario
askUser()
