import { encryptionKeyInputSchema } from '#shared/schemas/encryptionKey'
import { encryptionKeyService } from '../../services/encryptionKeyService'
import { toHttpError } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, encryptionKeyInputSchema.parse)
  try {
    const key = await encryptionKeyService.add(input)
    setResponseStatus(event, 201)
    return key
  } catch (error) {
    toHttpError(error)
  }
})
