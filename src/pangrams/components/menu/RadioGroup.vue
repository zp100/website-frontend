<script setup lang="ts">
const props = defineProps<{
    options: Array<{ value: string; label: string }>
}>()
const emit = defineEmits<{
    change: [ value: string ]
}>()

const model = defineModel()
</script>



<template>
    <template v-for="option in options" :key="option.value">
        <input type="radio" :id="option.value" :value="option.value" v-model="model" />
        <label :for="option.value">
            {{ option.label }}
        </label>
        <br />
    </template>
</template>
