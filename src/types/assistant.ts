import type { Car } from './car'

export interface AssistantRecommendationResponse {
  text: string
  cars: Car[]
}

export interface ChatMessageItem {
  role: 'user' | 'assistant'
  text: string
  cars?: Car[]
}

export type ChatMessage = ChatMessageItem

export interface RawAssistantRecommendationResponse {
  text?: string
  response?: string
  answer?: string
  message?: string
  cars?: Car[]
  recommendations?: Car[]
  items?: Car[]
}
