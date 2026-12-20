<script setup lang="ts">
const route = useRoute()
const { data: guide } = await useHelpGuide(() => route.path)
// Affiche la page d'erreur 404 plutôt qu'une page vide
if (!guide.value) throw createError({ statusCode: 404, statusMessage: 'Guide introuvable', fatal: true })

useSeoMeta({ title: guide.value.title, description: guide.value.description })
</script>

<template>
  <div v-if="guide">
    <PageHeader :icon="guide.icon" :title="guide.title" :description="guide.description" back-to="/help" back-label="Tous les guides" />
    <article class="guide-prose max-w-3xl">
      <ContentRenderer :value="guide" />
    </article>
  </div>
</template>
