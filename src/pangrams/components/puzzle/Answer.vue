<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import GenericDialog from '../GenericDialog.vue'

const props = defineProps<{
    found_word: string
    is_pangram: boolean
    is_flash_in: boolean
    guess: string
}>()
const display_found_word = computed(() => props.found_word.toLocaleUpperCase())
const is_guess_prefix = computed(() => props.found_word.startsWith(props.guess))

const answer_el = useTemplateRef('answer')
const show_dialog = ref(false)
onMounted(async () => {
    answer_el.value?.scrollIntoView({ block: 'nearest' })
    await fetch_definition()
})

type Definition = {
    variants: Array<{
        id: string
        pronunciation?: string
        category: string
        defs: string[]
    }>
}
const definition = ref<Definition | null>(null)
const main_variant = computed(() => definition.value?.variants[0] ?? null)
async function fetch_definition(): Promise<void> {
    const api_url = import.meta.env.VITE_BACKEND_URL
    const define_url = `${api_url}/pangrams/define/${props.found_word}`
    const response = await fetch(define_url)
    definition.value = await response.json()
}
</script>



<template>
    <div
        ref="answer"
        class="text-block answer"
        :class="{ 'flash-in': is_flash_in }"
        @click="show_dialog = true"
    >
        <span :class="{ pangram: is_pangram }">
            <template v-if="is_guess_prefix">
                <span class="prefix">
                    {{ display_found_word.slice(0, guess.length) }}
                </span>
                <span>
                    {{ display_found_word.slice(guess.length) }}
                </span>
            </template>
            <template v-else>
                {{ display_found_word }}
            </template>
        </span>
    </div>

    <template v-if="show_dialog">
        <GenericDialog
            :action_buttons="{ cancel: 'Close' }"
            @cancel="show_dialog = false"
        >
            <template v-if="definition">
                <template v-if="main_variant">
                    <div class="header-line">
                        <div class="header-main">
                            {{ main_variant.id }}
                        </div>

                        <template v-if="main_variant.pronunciation">
                            <div class="separator">
                                &middot;
                            </div>

                            <div>
                                /{{ main_variant.pronunciation }}/
                            </div>
                        </template>

                        <template v-if="main_variant.id !== found_word">
                            <div class="separator">
                                &middot;
                            </div>

                            <div>
                                as "{{ found_word }}"
                            </div>
                        </template>
                    </div>

                    <template v-for="variant in definition.variants">
                        <p>
                            {{ variant.category }}
                        </p>

                        <ul>
                            <template v-for="def in variant.defs">
                                <li>
                                    <p>
                                        {{ def.replace(/:$/, ': <...>') }}
                                    </p>
                                </li>
                            </template>
                        </ul>
                    </template>
                </template>

                <template v-else>
                    <p>
                        No definitions found
                    </p>
                </template>
            </template>

            <template v-else>
                <p>
                    Loading...
                </p>
            </template>
        </GenericDialog>
    </template>
</template>



<style scoped>
.answer {
    scroll-margin: 20px;
    color: var(--off-white);
    cursor: pointer;
}

.flash-in {
    animation: flash-in 1000ms linear;
}

@keyframes flash-in {
    from {
        background-color: var(--muted);
    }

    to {
        background-color: transparent;
    }
}

.pangram {
    color: transparent;
    background: linear-gradient(135deg, #f99, #9f9, #99f, #f99);
    background-clip: text;
    font-weight: bold;
}

.prefix {
    color: white;
    background-color: var(--muted);
}

.header-line {
    display: flex;
    flex-flow: row wrap;
    align-items: baseline;
    gap: var(--separator-gap-size);

    color: var(--muted);
}

.header-main {
    color: var(--off-white);
    font-weight: bold;
}

ul {
    padding-left: 20px;
    list-style-type: circle;
}
</style>
