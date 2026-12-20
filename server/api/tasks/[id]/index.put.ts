import { taskInputSchema } from '#shared/schemas/task'
import { taskService } from '../../../services/taskService'
import { getIdParam, toHttpError } from '../../../utils/http'

export default defineEventHandler(async (event) => {
  const id = getIdParam(event)
  const input = await readValidatedBody(event, taskInputSchema.parse)
  let task: ReturnType<typeof taskService.update> = null
  try {
    task = taskService.update(id, input)
  } catch (error) {
    toHttpError(error)
  }
  if (!task) throw createError({ statusCode: 404, statusMessage: 'Tâche introuvable' })
  return task
})
