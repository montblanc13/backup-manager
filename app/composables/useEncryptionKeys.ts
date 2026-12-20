/** Clés publiques GPG enregistrées (état partagé entre la page Chiffrement et le formulaire de tâche) */
export function useEncryptionKeys() {
  return useAsyncData('encryption-keys', () => backupApi.listEncryptionKeys(), { default: () => [] })
}
