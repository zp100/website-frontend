<script setup lang="ts">
import { puzzles_key } from '@/pangrams/util'
import { computed, inject, ref } from 'vue'
import GenericButton from '../GenericButton.vue'
import GenericDialog from '../GenericDialog.vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';

const props = defineProps<{
    puzzle_num: number
}>()
const emit = defineEmits<{
    close_menu: []
}>()
const puzzles = inject(puzzles_key)!
const puzzle = computed(() => puzzles.my_puzzle_list.value[props.puzzle_num]!)
const is_solved = computed(() => puzzle.value.found_words.length === puzzle.value.answer_word_list.length)

function play_or_view_puzzle(): void {
    puzzles.set_current_puzzle_num(props.puzzle_num)
    emit('close_menu')
}

const show_reveal_dialog = ref(false)
function reveal_puzzle(): void {
    const updated_puzzle = { ...puzzle.value }
    updated_puzzle.found_words = updated_puzzle.answer_word_list
    const new_my_puzzle_list = puzzles.my_puzzle_list.value.toSpliced(props.puzzle_num, 1, updated_puzzle)
    puzzles.set_my_puzzle_list(new_my_puzzle_list)

    show_reveal_dialog.value = false
    puzzles.set_current_puzzle_num(props.puzzle_num)
    emit('close_menu')
}

const show_delete_dialog = ref(false)
function delete_puzzle(): void {
    if (puzzles.current_puzzle_num.value >= props.puzzle_num) {
        puzzles.set_current_puzzle_num(puzzles.current_puzzle_num.value - 1)
    }
    const new_my_puzzle_list = puzzles.my_puzzle_list.value.filter((_, i) => i !== props.puzzle_num)
    puzzles.set_my_puzzle_list(new_my_puzzle_list)

    if (puzzles.my_puzzle_list.value.length < 1) {
        puzzles.create_puzzle()
    }

    show_delete_dialog.value = false
}
</script>



<template>
    <div class="puzzle">
        <div class="info">
            <div>
                <template v-for="letter in puzzle.letters">
                    <span
                        class="text-block letter"
                        :class="{ 'key-letter': puzzle.game_mode === 'classic' && letter === puzzle.key_letter }"
                    >
                        {{ letter.toLocaleUpperCase() }}
                    </span>
                </template>
            </div>

            <div>
                <template v-if="puzzle.game_mode === 'classic'">
                    Classic
                </template>
                <template v-if="puzzle.game_mode === 'unlocked'">
                    Unlocked
                </template>
                <template v-if="puzzle.game_mode === 'scramble'">
                    Scramble
                </template>
            </div>
        </div>

        <div class="info">
            <div class="stats-line">
                <div>
                    Words: {{ puzzle.found_words.length }}

                    <template v-if="is_solved">
                        <FontAwesomeIcon icon="fa-solid fa-circle-check" class="full" />
                    </template>
                </div>

                <template v-if="puzzle.hints_used > 0">
                    <div class="separator">
                        &middot;
                    </div>

                    <div>
                        <FontAwesomeIcon icon="fa-solid fa-lightbulb" />&times;{{ puzzle.hints_used }}
                    </div>
                </template>
            </div>

            <div class="button-row">
                <template v-if="is_solved">
                    <GenericButton
                        title="View"
                        class="menu-button"
                        @click="play_or_view_puzzle()"
                    >
                        View
                    </GenericButton>

                    <GenericButton
                        title="Delete"
                        class="menu-button"
                        @click="show_delete_dialog = true"
                    >
                        Delete
                    </GenericButton>

                    <template v-if="show_delete_dialog">
                        <GenericDialog
                            :action_buttons="{ cancel: 'Cancel', affirmative: 'Delete' }"
                            @cancel="show_delete_dialog=false"
                            @affirmative="delete_puzzle()"
                        >
                            <p>Are you sure you want to delete this puzzle?</p>
                        </GenericDialog>
                    </template>
                </template>

                <template v-else>
                    <GenericButton
                        title="Play"
                        class="menu-button"
                        @click="play_or_view_puzzle()"
                    >
                        Play
                    </GenericButton>

                    <GenericButton
                        title="Reveal"
                        class="menu-button"
                        @click="show_reveal_dialog = true"
                    >
                        Reveal
                    </GenericButton>

                    <template v-if="show_reveal_dialog">
                        <GenericDialog
                            :action_buttons="{ cancel: 'Cancel', affirmative: 'Reveal' }"
                            @cancel="show_reveal_dialog=false"
                            @affirmative="reveal_puzzle()"
                        >
                            <p>Are you sure you want to reveal all of the words for this puzzle?</p>
                        </GenericDialog>
                    </template>
                </template>
            </div>
        </div>
    </div>
</template>



<style scoped>
.puzzle {
    padding: 10px;
    background-color: var(--off-black);
    outline: 2px solid var(--border-color);
    border-radius: var(--roundness);

    display: flex;
    flex-flow: column nowrap;
    gap: var(--gap-size);
}

.letter {
    color: var(--off-white);
}

.key-letter {
    color: yellow;
}

.info {
    display: flex;
    flex-flow: row nowrap;
    align-items: center;
    justify-content: space-between;

    .stats-line {
        display: flex;
        flex-flow: row nowrap;
        align-items: center;
        gap: var(--separator-gap-size);
    }

    .button-row {
        display: flex;
        flex-flow: row nowrap;
        justify-content: flex-end;
        gap: var(--gap-size);
    }
}

.full {
    color: lime;
}
</style>
