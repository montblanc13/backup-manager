import { encryptionKeyService } from '../../services/encryptionKeyService'
import { getIdParam, toHttpError } from '../../utils/http'

export default defineEventHandler((event) => {
  const id = getIdParam(event)
  let removed = false
  try {
    removed = encryptionKeyService.remove(id)
  } catch (error) {
    toHttpError(error)
  }
  if (!removed) throw createError({ statusCode: 404, statusMessage: 'Clé introuvable' })
  setResponseStatus(event, 204)
  return null
})
