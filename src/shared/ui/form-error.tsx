import { splitMessage } from './feedback'
import { InlineMessage } from './message'

/**
 * A form's result or problem (design v5, rung 2): an InlineMessage next to the submit button. A message written as two sentences shows
 * the first as the title and the rest as what it means / what to do.
 */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  const { title, body } = splitMessage(message)
  return (
    <InlineMessage tone="danger" title={title}>
      {body}
    </InlineMessage>
  )
}
