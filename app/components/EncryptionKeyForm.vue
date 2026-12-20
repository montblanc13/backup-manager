<script setup lang="ts">
import { encryptionKeyInputSchema, type EncryptionKeyInput } from '#shared/schemas/encryptionKey'

defineProps<{ loading?: boolean }>()
const emit = defineEmits<{ submit: [input: EncryptionKeyInput], cancel: [] }>()

const state = reactive({ label: '', armoredKey: '' })
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')

// Remplit le champ depuis un fichier exporté (.asc), lu dans le navigateur
async function loadFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) state.armoredKey = await file.text()
  input.value = ''
}

function onSubmit() {
  emit('submit', encryptionKeyInputSchema.parse(state))
}
</script>

<template>
  <UForm :schema="encryptionKeyInputSchema" :state="state" class="space-y-5" @submit="onSubmit">
    <UFormField label="Nom" name="label" help="Pour la reconnaître, ex. « Clé principale » ou « Clé de secours »" required>
      <UInput v-model="state.label" class="w-full" />
    </UFormField>
    <UFormField label="Clé publique" name="armoredKey" required>
      <UTextarea v-model="state.armoredKey" :rows="8" placeholder="-----BEGIN PGP PUBLIC KEY BLOCK-----" class="w-full font-mono text-xs" spellcheck="false" />
      <template #help>
        Résultat de <code class="font-mono">gpg --armor --export votre@adresse</code>
      </template>
    </UFormField>
    <input ref="fileInput" type="file" accept=".asc,.gpg,.pub,.txt" class="hidden" aria-hidden="true" tabindex="-1" @change="loadFile">
    <UButton color="neutral" variant="outline" size="sm" icon="i-lucide-file-up" label="Charger un fichier .asc" @click="fileInput?.click()" />
    <div class="flex justify-end gap-2 border-t border-default pt-4">
      <UButton color="neutral" variant="ghost" label="Annuler" @click="emit('cancel')" />
      <UButton type="submit" :loading="loading" label="Ajouter la clé" />
    </div>
  </UForm>
</template>
