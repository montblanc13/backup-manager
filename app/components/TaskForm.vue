<script setup lang="ts">
import type { BackupTask, CronSuggestion } from '#shared/types/backup'
import { taskInputSchema, type TaskInput } from '#shared/schemas/task'
import { bytesToVolume, volumeToBytes, type VolumeUnit } from '#shared/utils/retention'

const props = defineProps<{ task?: BackupTask, loading?: boolean }>()
const emit = defineEmits<{ submit: [input: TaskInput], cancel: [] }>()

const initialVolume = bytesToVolume(props.task?.retentionMaxBytes)

const state = reactive({
  name: props.task?.name ?? '',
  sourcePath: props.task?.sourcePath ?? '',
  destinationPath: props.task?.destinationPath ?? '',
  cron: props.task?.cron ?? '0 3 * * *',
  // Une exclusion par ligne dans le champ texte
  exclusionsText: props.task?.exclusions.join('\n') ?? '',
  enabled: props.task?.enabled ?? true,
  // Rétention : champs texte, vides = pas de limite
  // UInput type="number" renvoie un nombre (ou undefined si vidé) : le type doit l'accepter
  retentionFilesText: (props.task?.retentionMaxFiles?.toString() ?? '') as string | number | undefined,
  retentionVolumeText: initialVolume.value,
  retentionUnit: initialVolume.unit as VolumeUnit,
  encrypted: props.task?.encrypted ?? false
})

// Sans clé publique enregistrée, le chiffrement ne peut pas être activé
const { data: encryptionKeys } = useEncryptionKeys()

// Convertit l'état du formulaire en entrée validée par le schéma partagé
// Quel sélecteur de dossier est ouvert (aucun, source ou destination)
const pickerOpen = reactive({ source: false, destination: false })

// --- Suggestion de cron par IA à partir d'une description en langage naturel ---
const aiDescription = ref('')
const aiLoading = ref(false)
const aiError = ref<string | null>(null)
const suggestion = ref<CronSuggestion | null>(null)
// Évite de relancer l'IA si le texte n'a pas changé entre deux sorties de champ
let lastDescribed = ''

async function suggestFromDescription() {
  const description = aiDescription.value.trim()
  if (description.length < 3 || description === lastDescribed) return
  lastDescribed = description
  aiLoading.value = true
  aiError.value = null
  suggestion.value = null
  try {
    suggestion.value = await backupApi.suggestCron(description)
  } catch (error: any) {
    aiError.value = error?.data?.statusMessage ?? 'Suggestion impossible'
    lastDescribed = ''
  } finally {
    aiLoading.value = false
  }
}

function applySuggestion() {
  if (!suggestion.value) return
  state.cron = suggestion.value.cron
  suggestion.value = null
}

const parsed = computed(() => {
  const { exclusionsText, retentionFilesText, retentionVolumeText, retentionUnit, ...rest } = state
  const filesText = String(retentionFilesText ?? '').trim()
  return {
    ...rest,
    exclusions: exclusionsText.split('\n').map(l => l.trim()).filter(Boolean),
    retentionMaxFiles: filesText === '' ? null : Number(filesText),
    retentionMaxBytes: volumeToBytes(retentionVolumeText, retentionUnit)
  }
})

function onSubmit() {
  emit('submit', taskInputSchema.parse(parsed.value))
}
</script>

<template>
  <UForm :schema="taskInputSchema" :state="parsed" class="space-y-5" @submit="onSubmit">
    <UFormField label="Nom" name="name" required>
      <UInput v-model="state.name" class="w-full" />
    </UFormField>
    <UFormField label="Dossier source" name="sourcePath" required>
      <div class="flex gap-2">
        <UInput v-model="state.sourcePath" placeholder="/data/documents" class="w-full" />
        <UButton icon="i-lucide-folder-open" color="neutral" variant="outline" aria-label="Parcourir la source" @click="pickerOpen.source = true" />
      </div>
    </UFormField>
    <UFormField label="Destination" name="destinationPath" required>
      <div class="flex gap-2">
        <UInput v-model="state.destinationPath" placeholder="/backups/documents" class="w-full" />
        <UButton icon="i-lucide-folder-open" color="neutral" variant="outline" aria-label="Parcourir la destination" @click="pickerOpen.destination = true" />
      </div>
    </UFormField>
    <UFormField label="Planification (cron)" name="cron" help="Ex. « 0 3 * * * » = tous les jours à 03:00" required>
      <UInput v-model="state.cron" class="w-full font-mono" />
    </UFormField>
    <!-- Description en langage naturel -> proposition de cron par IA (à la sortie du champ) -->
    <div class="space-y-2">
      <UInput
        v-model="aiDescription"
        icon="i-lucide-sparkles"
        :loading="aiLoading"
        size="sm"
        class="w-full"
        placeholder="Décrire la programmation, ex. « chaque nuit à 2h, du lundi au vendredi »"
        aria-label="Décrire la programmation en langage naturel"
        @blur="suggestFromDescription"
      />
      <UAlert v-if="aiError" color="warning" variant="subtle" icon="i-lucide-circle-alert" :title="aiError" />
      <UCard v-if="suggestion" variant="subtle" :ui="{ root: 'ring-primary/30', body: 'p-3 sm:p-3 space-y-2' }">
        <div class="flex items-center justify-between gap-2">
          <code class="font-mono font-semibold">{{ suggestion.cron }}</code>
          <div class="flex gap-2">
            <UButton size="xs" color="neutral" variant="ghost" label="Ignorer" @click="suggestion = null" />
            <UButton size="xs" icon="i-lucide-check" label="Utiliser" @click="applySuggestion" />
          </div>
        </div>
        <p class="text-sm">{{ suggestion.explanation }}</p>
        <p class="text-xs text-muted">
          Prochaines exécutions : {{ suggestion.nextRuns.map(d => formatDate(d)).join(' · ') }}
        </p>
      </UCard>
    </div>
    <UFormField label="Exclusions" name="exclusions" help="Un pattern glob par ligne (ex. *.log, node_modules)">
      <UTextarea v-model="state.exclusionsText" :rows="3" class="w-full font-mono" />
    </UFormField>
    <!-- Rétention des archives de la destination -->
    <fieldset class="space-y-3 rounded-lg border border-default bg-elevated/40 p-4">
      <legend class="sr-only">Rétention</legend>
      <div class="flex items-center gap-1.5 text-sm font-semibold text-highlighted" aria-hidden="true">
        <UIcon name="i-lucide-archive-restore" class="size-4 text-muted" />
        Rétention
      </div>
      <p class="text-xs text-muted">
        Après chaque sauvegarde réussie, les archives les plus anciennes de cette tâche sont supprimées au-delà de la limite.
        Laissez vide pour tout conserver ; si les deux limites sont renseignées, les deux s'appliquent.
        L'archive qui vient d'être créée est toujours conservée.
      </p>
      <div class="grid gap-4 sm:grid-cols-2">
        <UFormField label="Nombre max. d'archives" name="retentionMaxFiles">
          <UInput v-model="state.retentionFilesText" type="number" min="1" step="1" placeholder="Illimité" class="w-full" />
        </UFormField>
        <UFormField label="Volume max." name="retentionMaxBytes" help="1 M = 1024² o, 1 G = 1024³ o">
          <div class="flex gap-2">
            <UInput v-model="state.retentionVolumeText" inputmode="decimal" placeholder="Illimité, ex. 500" class="w-full" />
            <USelect v-model="state.retentionUnit" :items="['M', 'G']" class="w-20" aria-label="Unité du volume" />
          </div>
        </UFormField>
      </div>
    </fieldset>
    <div class="space-y-1.5">
      <USwitch
        v-model="state.encrypted"
        :disabled="!encryptionKeys.length && !state.encrypted"
        label="Chiffrer les archives (GPG)"
        description="Lisibles uniquement avec la clé privée de l'une des clés enregistrées."
      />
      <p v-if="!encryptionKeys.length" class="text-xs text-muted">
        Aucune clé publique enregistrée : <NuxtLink to="/encryption" class="text-primary underline underline-offset-3">en ajouter une</NuxtLink>.
      </p>
    </div>
    <USwitch v-model="state.enabled" label="Tâche active" description="Une tâche désactivée n'est plus planifiée." />
    <div class="flex justify-end gap-2 border-t border-default pt-4">
      <UButton color="neutral" variant="ghost" label="Annuler" @click="emit('cancel')" />
      <UButton type="submit" :loading="loading" label="Enregistrer" />
    </div>
  </UForm>
  <FolderPicker v-model="state.sourcePath" v-model:open="pickerOpen.source" title="Choisir le dossier source" />
  <FolderPicker v-model="state.destinationPath" v-model:open="pickerOpen.destination" title="Choisir la destination" />
</template>
