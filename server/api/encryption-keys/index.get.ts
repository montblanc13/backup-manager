import { encryptionKeyService } from '../../services/encryptionKeyService'

export default defineEventHandler(() => encryptionKeyService.list())
