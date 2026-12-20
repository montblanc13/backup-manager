<script setup lang="ts">
import type { EncryptionKey } from '#shared/types/backup'
import type { EncryptionKeyInput } from '#shared/schemas/encryptionKey'

const toast = useToast()
useSeoMeta({ title: 'Chiffrement' })
const { data: keys, refresh } = await useEncryptionKeys()

const showForm = ref(false)
const saving = ref(false)

async function addKey(input: EncryptionKeyInput) {
  saving.value = true
  try {
    await backupApi.addEncryptionKey(input)
    showForm.value = false
    await refresh()
  } catch (error: any) {
    toast.add({ title: 'Ajout impossible', description: error?.data?.statusMessage, color: 'error' })
  } finally {
    saving.value = false
  }
}

async function removeKey(key: EncryptionKey) {
  if (!confirm(`Supprimer la clé « ${key.label} » ? Les prochaines archives ne pourront plus être ouvertes avec elle.`)) return
  try {
    await backupApi.deleteEncryptionKey(key.id)
    await refresh()
  } catch (error: any) {
    toast.add({ title: 'Suppression impossible', description: error?.data?.statusMessage, color: 'error' })
  }
}
</script>

<template>
  <div>
    <PageHeader icon="i-lucide-key-round" title="Chiffrement" description="Clés GPG publiques utilisées pour chiffrer les archives des tâches qui le demandent.">
      <template #actions>
        <UButton icon="i-lucide-plus" label="Ajouter une clé" @click="showForm = true" />
      </template>
    </PageHeader>

    <div class="space-y-6">
      <UAlert
        color="info"
        variant="subtle"
        icon="i-lucide-info"
        title="Gardez votre clé privée en lieu sûr, hors de ce serveur"
        description="Sans elle, une archive chiffrée est définitivement illisible. Chaque archive peut être ouverte avec n'importe laquelle des clés ci-dessous : ajoutez une clé de secours."
      />

      <UCard v-if="!keys.length" :ui="{ root: 'shadow-xs' }">
        <UEmpty
          icon="i-lucide-key-round"
          title="Aucune clé publique"
          description="Ajoutez votre clé, puis activez « Chiffrer les archives » dans vos tâches."
          :actions="[{ label: 'Ajouter une clé', icon: 'i-lucide-plus', onClick: () => { showForm = true } }]"
          variant="naked"
        />
      </UCard>

      <ul v-else class="space-y-3">
        <li v-for="key in keys" :key="key.id">
          <UCard :ui="{ root: 'shadow-xs' }">
            <div class="flex items-start justify-between gap-4">
              <div class="min-w-0 space-y-1.5">
                <div class="flex flex-wrap items-center gap-2">
                  <h2 class="font-semibold text-highlighted">{{ key.label }}</h2>
                  <UBadge v-if="key.problem" color="error" variant="subtle" icon="i-lucide-circle-x" :label="key.problem" />
                  <UBadge v-else color="success" variant="subtle" icon="i-lucide-circle-check" label="Utilisable" />
                </div>
                <p v-if="key.userId" class="wrap-anywhere text-sm text-toned">{{ key.userId }}</p>
                <p class="wrap-anywhere font-mono text-xs text-muted"><span class="sr-only">Empreinte : </span>{{ formatFingerprint(key.fingerprint) }}</p>
                <p class="text-xs text-muted">{{ key.expiresAt ? `Expire le ${formatDate(key.expiresAt)}` : 'N\'expire pas' }}</p>
              </div>
              <UButton icon="i-lucide-trash-2" color="error" variant="ghost" :aria-label="`Supprimer la clé ${key.label}`" @click="removeKey(key)" />
            </div>
          </UCard>
        </li>
      </ul>

      <p class="text-sm text-muted">
        Vérifiez que l'empreinte correspond à celle de <code class="font-mono text-xs">gpg --fingerprint</code>.
        <NuxtLink to="/help/chiffrement" class="text-primary underline underline-offset-3">Créer une clé et restaurer une archive chiffrée</NuxtLink>
      </p>
    </div>

    <UModal v-model:open="showForm" title="Ajouter une clé publique" description="Seule la clé publique est nécessaire pour chiffrer.">
      <template #body>
        <EncryptionKeyForm :loading="saving" @submit="addKey" @cancel="showForm = false" />
      </template>
    </UModal>
  </div>
</template>
