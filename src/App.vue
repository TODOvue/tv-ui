<script setup>
import { RouterView } from 'vue-router';
import { provide } from 'vue';

import { resolvePath } from './registry';

provide('TV_DEMO_CONTEXT', {
  resolvePath,
});
</script>

<template>
  <router-view />
</template>
