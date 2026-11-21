<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';

const props = defineProps<{
    option: string
    default: boolean
}>()

const is_checked = ref(false)
onMounted(() => {
    const local_option = window.localStorage.getItem(props.option)
    is_checked.value = (local_option ? JSON.parse(local_option) : props.default)
})

watch(() => is_checked.value, () => {
    window.localStorage.setItem(props.option, JSON.stringify(is_checked.value))
})
</script>



<template>
    <div>
        <input type="checkbox" :id="option" :name="option" v-model="is_checked" />
        <label :for="option">
            <slot></slot>
        </label>
    </div>
</template>
