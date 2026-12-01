<script setup lang="ts">
import { puzzles_key, type GameMode } from '@/pangrams/util'
import { inject, ref } from 'vue'
import GenericButton from '../GenericButton.vue'
import RadioGroup from './RadioGroup.vue'

const emit = defineEmits<{
    close_menu: []
}>()
const puzzles = inject(puzzles_key)!

const game_mode = ref<GameMode>('classic')
const tiles = ref('random-7')
const size = ref('medium')

async function create_puzzle(): Promise<void> {
    emit('close_menu')

    const tile_count = {
        'random-5': 5,
        'random-7': 7,
        'random-9': 9,
    }[tiles.value]

    const word_count = {
        'small': 30,
        'medium': 50,
        'large': 80,
        'x-large': 120,
    }[size.value]

    await puzzles.create_puzzle(game_mode.value, tile_count, word_count)
}
</script>



<template>
    <h3>Game Mode</h3>
    <RadioGroup
        :options="[
            { value: 'classic', label: 'Classic' },
            { value: 'unlocked', label: 'Unlocked' },
            { value: 'scramble', label: 'Scramble' },
        ]"
        v-model="game_mode"
    />
    <template v-if="game_mode === 'classic'">
        <p>Create words using the key tile.</p>
    </template>
    <template v-if="game_mode === 'unlocked'">
        <p>No limits!</p>
    </template>
    <template v-if="game_mode === 'scramble'">
        <p>Tiles can only be used once per word.</p>
    </template>

    <h3>Tiles</h3>
    <RadioGroup
        :options="[
            { value: 'random-5', label: 'Random 5' },
            { value: 'random-7', label: 'Random 7' },
            { value: 'random-9', label: 'Random 9' },
            { value: 'custom', label: 'Custom', is_disabled: true },
        ]"
        v-model="tiles"
    />
    <template v-if="tiles === 'custom'">
        <br />
        <label for="custom-letters">Custom letters: </label>
        <input type="text" id="custom-letters" name="custom-letters" maxlength="12" />
    </template>

    <h3>Puzzle Size</h3>
    <RadioGroup
        :options="[
            { value: 'small', label: 'Small (up to 30 words)' },
            { value: 'medium', label: 'Medium (up to 50 words)' },
            { value: 'large', label: 'Large (up to 80 words)' },
            { value: 'x-large', label: 'Extra large (up to 120 words)' },
        ]"
        v-model="size"
    />

    <br />
    <GenericButton
        title="Create"
        class="menu-button full"
        @click="create_puzzle()"
    >
        Create
    </GenericButton>
</template>



<style scoped>
/* ... */
</style>
