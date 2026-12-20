import { createWriteStream } from 'node:fs'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { createMessage, encrypt, type PublicKey } from 'openpgp'

/**
 * Chiffre un flux au format OpenPGP (lisible par `gpg --decrypt`) et l'écrit dans un fichier.
 * Tout passe en flux : rien n'est écrit en clair sur le disque, la mémoire reste bornée.
 */
export async function writeEncrypted(source: ReadableStream<Uint8Array>, path: string, recipients: PublicKey[]): Promise<void> {
  const message = await createMessage({ binary: source })
  const encrypted = await encrypt({ message, encryptionKeys: recipients, format: 'binary' })
  await pipeline(Readable.fromWeb(encrypted as any), createWriteStream(path))
}
