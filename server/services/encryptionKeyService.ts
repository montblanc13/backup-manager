import { readKeys, type Key, type PublicKey } from 'openpgp'
import type { EncryptionKey } from '#shared/types/backup'
import type { EncryptionKeyInput } from '#shared/schemas/encryptionKey'
import { encryptionKeyRepository, type StoredEncryptionKey } from '../repositories/encryptionKeyRepository'
import { taskRepository } from '../repositories/taskRepository'

/** Erreur métier sur les clés de chiffrement (code HTTP associé) */
export class EncryptionKeyError extends Error {
  constructor(message: string, readonly statusCode = 400) { super(message) }
}

/** Lit une clé publique unique ; refuse une clé privée, qui n'a rien à faire sur le serveur */
async function parsePublicKey(armoredKey: string): Promise<PublicKey> {
  let keys: Key[]
  try {
    keys = await readKeys({ armoredKeys: armoredKey })
  } catch {
    throw new EncryptionKeyError('Clé GPG illisible : collez le bloc complet produit par « gpg --armor --export »')
  }
  if (keys.length !== 1) throw new EncryptionKeyError('Collez une seule clé publique à la fois')
  if (keys[0]!.isPrivate()) throw new EncryptionKeyError('Ceci est une clé privée : ne la partagez jamais, collez la clé publique')
  return keys[0]!
}

/** Raison pour laquelle la clé ne peut pas chiffrer maintenant (révoquée, expirée...), null si elle est utilisable */
async function findProblem(key: PublicKey): Promise<string | null> {
  if (await key.isRevoked()) return 'Clé révoquée'
  const expiration = await key.getExpirationTime()
  if (expiration instanceof Date && expiration <= new Date()) return 'Clé expirée'
  try {
    await key.getEncryptionKey()
    return null
  } catch {
    return 'Aucune sous-clé de chiffrement valide (expirée, révoquée ou absente)'
  }
}

async function toEncryptionKey(stored: StoredEncryptionKey): Promise<EncryptionKey> {
  const { armoredKey, ...summary } = stored
  const key = await parsePublicKey(armoredKey)
  const expiration = await key.getExpirationTime()
  return {
    ...summary,
    expiresAt: expiration instanceof Date ? expiration.toISOString() : null,
    problem: await findProblem(key)
  }
}

/** Clés publiques GPG : toutes sont destinataires de chaque archive chiffrée */
export const encryptionKeyService = {
  list(): Promise<EncryptionKey[]> {
    return Promise.all(encryptionKeyRepository.findAll().map(toEncryptionKey))
  },

  async add(input: EncryptionKeyInput): Promise<EncryptionKey> {
    const key = await parsePublicKey(input.armoredKey)
    const problem = await findProblem(key)
    if (problem) throw new EncryptionKeyError(`Clé inutilisable : ${problem.toLowerCase()}`)
    const fingerprint = key.getFingerprint().toUpperCase()
    if (encryptionKeyRepository.existsByFingerprint(fingerprint)) {
      throw new EncryptionKeyError('Cette clé est déjà enregistrée', 409)
    }
    return toEncryptionKey(encryptionKeyRepository.create({
      label: input.label, armoredKey: key.armor(), fingerprint, userId: key.getUserIDs()[0] ?? null
    }))
  },

  /** Supprime une clé ; la dernière est protégée tant qu'une tâche chiffrée en dépend */
  remove(id: number): boolean {
    const keys = encryptionKeyRepository.findAll()
    if (!keys.some(k => k.id === id)) return false
    if (keys.length === 1 && taskRepository.countEncrypted() > 0) {
      throw new EncryptionKeyError('Dernière clé utilisée par des tâches chiffrées : ajoutez une autre clé ou désactivez leur chiffrement', 409)
    }
    return encryptionKeyRepository.delete(id)
  },

  /** Refuse d'activer le chiffrement d'une tâche sans clé enregistrée */
  assertAvailable(): void {
    if (!encryptionKeyRepository.findAll().length) {
      throw new EncryptionKeyError('Ajoutez une clé GPG publique avant d\'activer le chiffrement', 409)
    }
  },

  /**
   * Destinataires d'une archive. Échoue si une seule clé est inutilisable : ignorer une clé
   * (de secours par exemple) sans le dire produirait des archives qu'elle ne peut pas ouvrir.
   */
  async loadRecipients(): Promise<PublicKey[]> {
    const stored = encryptionKeyRepository.findAll()
    if (!stored.length) throw new EncryptionKeyError('Chiffrement demandé mais aucune clé GPG publique n\'est enregistrée')
    return Promise.all(stored.map(async ({ armoredKey, label }) => {
      const key = await parsePublicKey(armoredKey)
      const problem = await findProblem(key)
      if (problem) throw new EncryptionKeyError(`Chiffrement impossible avec la clé « ${label} » : ${problem.toLowerCase()}`)
      return key
    }))
  }
}
