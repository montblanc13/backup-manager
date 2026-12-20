<script setup lang="ts">
// Logo de l'application (flèche de restauration autour d'une archive), aux couleurs du thème.
// Même dessin que public/favicon.svg : reporter toute modification dans les deux fichiers.
</script>

<template>
  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <rect width="32" height="32" rx="8" class="fill-primary" />
    <g class="stroke-(--ui-bg)" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round">
      <path d="M7 16a9 9 0 1 0 3.2-6.9L7 11.8" />
      <path d="M7 7v4.8h4.8" />
    </g>
    <rect x="13.5" y="13.5" width="5.5" height="5.5" rx="1.5" class="fill-(--ui-bg)" />
  </svg>
</template>
