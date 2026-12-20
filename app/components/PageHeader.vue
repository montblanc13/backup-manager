<script setup lang="ts">
// En-tête de page commun : lien de retour, icône, titre, sous-titre, actions (habillage : .page-header dans main.css)
defineProps<{ title: string, icon?: string, description?: string, backTo?: string, backLabel?: string }>()
</script>

<template>
  <div class="mb-6 space-y-2">
    <UButton v-if="backTo" :to="backTo" icon="i-lucide-arrow-left" variant="link" color="neutral" size="sm" :label="backLabel ?? 'Retour'" class="-ml-2.5" />
    <div class="page-header flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-4 shadow-xs sm:p-6">
      <div class="flex min-w-0 items-center gap-4">
        <span v-if="icon" class="hidden size-12 shrink-0 items-center justify-center rounded-lg bg-primary text-inverted shadow-sm sm:flex" aria-hidden="true">
          <UIcon :name="icon" class="size-6" />
        </span>
        <div class="min-w-0 space-y-1">
          <h1 class="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-semibold tracking-tight text-highlighted wrap-anywhere">
            {{ title }}
            <slot name="badge" />
          </h1>
          <p v-if="description" class="max-w-2xl text-sm text-toned">{{ description }}</p>
        </div>
      </div>
      <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </div>
  </div>
</template>
