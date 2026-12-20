import { taskInputSchema } from '#shared/schemas/task'
import { taskService } from '../../services/taskService'
import { toHttpError } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, taskInputSchema.parse)
  try {
    const task = taskService.create(input)
    setResponseStatus(event, 201)
    return task
  } catch (error) {
    toHttpError(error)
  }
})
