<script setup lang="ts">
import { onMounted, ref } from 'vue';

const props = defineProps<{
    option: string
}>()

const is_checked = ref(true)
onMounted(() => {
    const local_option = window.localStorage.getItem(props.option)
    if (local_option) {
        is_checked.value = JSON.parse(local_option)
    }
})

function toggle_checked() {
    is_checked.value = !is_checked.value
    window.localStorage.setItem(props.option, JSON.stringify(is_checked.value))
}
</script>



<template>
    <div>
        <input type="checkbox" :id="option" :checked="is_checked" @input="toggle_checked()" />
        <label :for="option">
            <slot></slot>
        </label>
    </div>
</template>
