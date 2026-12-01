// import { isAIMessage } from '@langchain/core/messages'
import { AIMessage } from '@langchain/core/messages'
import { createMiddleware } from 'langchain'

// Middleware para 'limpiar' los nombres en los mensajes de AI,
// eliminando la propiedad 'name' si existe para prevenir los errores de
// plantilla de Jinja en llama.cpp
export const cleanNamesMiddleware = createMiddleware({
  name: 'cleanNamesMiddleware',
  beforeModel: (state) => {
    const cleanMessages = state.messages.map((msg) => {
      if (AIMessage.isInstance(msg) && msg.name) {
        const edited = Object.assign(
          Object.create(Object.getPrototypeOf(msg)),
          msg,
        )
        delete edited.name
        return edited
      }
      return msg
    })

    return { messages: cleanMessages }
  },
})
