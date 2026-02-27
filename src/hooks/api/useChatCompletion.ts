import { useMutation } from '@tanstack/react-query'
import axios from 'axios'

interface ChatCompletionVariables {
  prompt: string
  taskType?: 'general' | 'summarize' | 'email' | 'code'
}

interface ChatCompletionResult {
  text: string
}

const DEFAULT_HF_URL =
  'https://api-inference.huggingface.co/models/microsoft/Phi-3-mini-4k-instruct'

const HF_API_URL = import.meta.env.VITE_HF_API_URL ?? DEFAULT_HF_URL
const HF_API_KEY = import.meta.env.VITE_HF_API_KEY

const client = axios.create({
  baseURL: HF_API_URL,
  headers: {
    'Content-Type': 'application/json',
    ...(HF_API_KEY ? { Authorization: `Bearer ${HF_API_KEY}` } : {}),
  },
})

function buildPrompt({ prompt, taskType }: ChatCompletionVariables): string {
  const baseSystem =
    'You are a helpful AI assistant similar to Microsoft Copilot. ' +
    'Answer clearly and concisely. When sharing code, keep it focused and well formatted.'

  let taskInstruction = ''

  switch (taskType) {
    case 'summarize':
      taskInstruction =
        ' Summarize the following text. Focus on the key points and keep the summary short and clear.'
      break
    case 'email':
      taskInstruction =
        ' Draft a professional, friendly email based on the following instructions. Include a clear subject and body.'
      break
    case 'code':
      taskInstruction =
        ' Provide a coding-focused answer. Include concise code examples and short explanations.'
      break
    default:
      taskInstruction = ''
  }

  return `${baseSystem}${taskInstruction}\n\nUser: ${prompt}\nAssistant:`
}

async function requestCompletion(
  variables: ChatCompletionVariables,
): Promise<ChatCompletionResult> {
  const composedPrompt = buildPrompt(variables)

  const response = await client.post('', {
    inputs: composedPrompt,
    parameters: {
      max_new_tokens: 512,
      temperature: 0.7,
      top_p: 0.95,
    },
  })

  const data = response.data

  if (Array.isArray(data) && data.length > 0 && data[0].generated_text) {
    const fullText: string = data[0].generated_text
    const [, assistantPart = fullText] = fullText.split('Assistant:')
    return { text: assistantPart.trim() }
  }

  if (typeof data === 'string') {
    return { text: data }
  }

  throw new Error('Unexpected response from AI API')
}

export function useChatCompletion() {
  return useMutation<ChatCompletionResult, Error, ChatCompletionVariables>({
    mutationFn: requestCompletion,
  })
}


