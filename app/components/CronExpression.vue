<script setup lang="ts">
// Expression cron : traduction en clair (si elle est simple) et expression brute en pastille
const props = defineProps<{ expression: string }>()
const label = computed(() => describeCron(props.expression))
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
    <span v-if="label" class="inline-flex items-center gap-1.5 text-toned">
      <UIcon name="i-lucide-calendar-clock" class="size-3.5 shrink-0 text-primary" aria-hidden="true" />
      {{ label }}
    </span>
    <code class="whitespace-nowrap rounded-sm border border-default bg-elevated px-1.5 py-0.5 font-mono text-[0.6875rem] leading-4 text-muted" title="Expression cron">{{ expression }}</code>
  </div>
</template>
