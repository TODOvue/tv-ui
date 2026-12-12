<script setup>
const count = ref(0);
const { alerts } = useAlert();
</script>

<template>
  <main>
    <h1>Consumer</h1>
    <TvButton
      button-text="Increment"
      @click-button="count++"
    />
    <output>{{ count }}</output>
    <span id="alerts">{{ alerts.length }}</span>
    <TvCard :config-card="{ title: 'Example card' }" />
  </main>
</template>

<style>
body {
  margin: 13px;
}
h1 {
  font-size: 27px;
}
</style>
