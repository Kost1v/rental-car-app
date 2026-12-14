import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import assistantReducer from './slices/assistantSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    assistant: assistantReducer,
  },
})

let previousMessages = store.getState().assistant.messages
store.subscribe(() => {
  const nextMessages = store.getState().assistant.messages
  if (previousMessages === nextMessages) return

  previousMessages = nextMessages
  try {
    if (nextMessages.length > 0) {
      sessionStorage.setItem('assistant_chat_history', JSON.stringify(nextMessages))
    } else {
      sessionStorage.removeItem('assistant_chat_history')
    }
  } catch (error) {
    console.error('Unable to persist assistant chat history:', error)
  }
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
