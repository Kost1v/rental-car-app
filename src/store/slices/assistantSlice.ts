import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { isAxiosError } from 'axios'
import { getAssistantRecommendations } from '../../api/assistant.api'
import { logout } from './authSlice'
import type { Car, ChatMessageItem } from '../../types'

interface AssistantState {
  messages: ChatMessageItem[]
  isLoading: boolean
  error: string | null
  currentRequestId: string | null
}

const isCar = (value: unknown): value is Car => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const car = value as Record<string, unknown>
  return typeof car.id === 'number'
    && typeof car.brand === 'string'
    && typeof car.model === 'string'
    && typeof car.year === 'number'
    && typeof car.category === 'string'
    && typeof car.transmission === 'string'
    && typeof car.fuel_type === 'string'
    && typeof car.seats === 'number'
    && typeof car.daily_price === 'string'
    && typeof car.currency === 'string'
    && typeof car.description === 'string'
}

const isChatMessageItem = (value: unknown): value is ChatMessageItem => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const message = value as Record<string, unknown>
  return (message.role === 'user' || message.role === 'assistant')
    && typeof message.text === 'string'
    && (message.cars === undefined
      || (Array.isArray(message.cars) && message.cars.every(isCar)))
}

const readInitialMessages = (): ChatMessageItem[] => {
  try {
    const storedMessages = sessionStorage.getItem('assistant_chat_history')
    if (!storedMessages) return []

    const parsed: unknown = JSON.parse(storedMessages)
    return Array.isArray(parsed) ? parsed.filter(isChatMessageItem) : []
  } catch {
    return []
  }
}

const initialState: AssistantState = {
  messages: readInitialMessages(),
  isLoading: false,
  error: null,
  currentRequestId: null,
}

export const sendAssistantMessage = createAsyncThunk<
  { text: string; cars: Car[] },
  string,
  { rejectValue: string }
>(
  'assistant/sendMessage',
  async (prompt, { rejectWithValue }) => {
    try {
      return await getAssistantRecommendations(prompt)
    } catch (error) {
      if (isAxiosError(error) && [503, 502, 504, 429].includes(error.response?.status ?? 0)) {
        return rejectWithValue('Асистент тимчасово недоступний. Спробуйте пізніше.')
      }
      return rejectWithValue('Не вдалося отримати рекомендації асистента.')
    }
  },
)

const assistantSlice = createSlice({
  name: 'assistant',
  initialState,
  reducers: {
    clearChat: (state) => {
      state.messages = []
      state.error = null
      state.isLoading = false
      state.currentRequestId = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendAssistantMessage.pending, (state, action) => {
        state.messages.push({ role: 'user', text: action.meta.arg })
        state.isLoading = true
        state.error = null
        state.currentRequestId = action.meta.requestId
      })
      .addCase(sendAssistantMessage.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return
        state.messages.push({
          role: 'assistant',
          text: action.payload.text,
          cars: action.payload.cars,
        })
        state.isLoading = false
        state.currentRequestId = null
      })
      .addCase(sendAssistantMessage.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return
        state.isLoading = false
        state.error = action.payload ?? action.error.message ?? 'Не вдалося отримати рекомендації асистента.'
        state.currentRequestId = null
      })
      .addCase(logout, (state) => {
        state.messages = []
        state.error = null
        state.isLoading = false
        state.currentRequestId = null
      })
  },
})

export const { clearChat } = assistantSlice.actions
export default assistantSlice.reducer
