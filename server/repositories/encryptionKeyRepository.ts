import { eq } from 'drizzle-orm'
import { getDb } from '../database/connection'
import { encryptionKeys } from '../database/schema'

export type StoredEncryptionKey = typeof encryptionKeys.$inferSelect

/** Accès aux données des clés publiques de chiffrement */
export const encryptionKeyRepository = {
  findAll(): StoredEncryptionKey[] {
    return getDb().select().from(encryptionKeys).orderBy(encryptionKeys.label).all()
  },

  existsByFingerprint(fingerprint: string): boolean {
    return !!getDb().select({ id: encryptionKeys.id }).from(encryptionKeys).where(eq(encryptionKeys.fingerprint, fingerprint)).get()
  },

  create(input: Pick<StoredEncryptionKey, 'label' | 'armoredKey' | 'fingerprint' | 'userId'>): StoredEncryptionKey {
    return getDb().insert(encryptionKeys).values({ ...input, createdAt: new Date().toISOString() }).returning().get()
  },

  delete(id: number): boolean {
    return getDb().delete(encryptionKeys).where(eq(encryptionKeys.id, id)).returning({ id: encryptionKeys.id }).all().length > 0
  }
}
