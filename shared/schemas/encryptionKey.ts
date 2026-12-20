import { z } from 'zod'

/** Clé publique GPG saisie par l'utilisateur (validée en détail par le serveur) */
export const encryptionKeyInputSchema = z.object({
  label: z.string().trim().min(1, 'Le nom est requis').max(100),
  armoredKey: z.string().trim().min(1, 'La clé publique est requise').max(200_000, 'Clé trop longue')
    // Vérifié aussi dans le navigateur : une clé privée collée par erreur n'est jamais envoyée
    .refine(v => !v.includes('PRIVATE KEY'), 'Ceci est une clé privée : ne la partagez jamais, collez la clé publique')
    .refine(v => v.includes('-----BEGIN PGP PUBLIC KEY BLOCK-----'), 'Le bloc doit commencer par « -----BEGIN PGP PUBLIC KEY BLOCK----- »')
})

export type EncryptionKeyInput = z.infer<typeof encryptionKeyInputSchema>
