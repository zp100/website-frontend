<script setup lang="ts">
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { computed, inject, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import { puzzles_key } from '../../util.ts'
import GenericButton from '../GenericButton.vue'
import GenericDialog from '../GenericDialog.vue'
import ActionButton from './ActionButton.vue'
import Answer from './Answer.vue'
import DynamicPopup from './DynamicPopup.vue'
import GuessLetter from './GuessLetter.vue'
import Stats from './Stats.vue'
import Tile from './Tile.vue'

const props = defineProps<{
    min_len: number
    word_list: string[]
}>()
const puzzles = inject(puzzles_key)!
const current_puzzle = computed(() => puzzles.my_puzzle_list.value[puzzles.current_puzzle_num.value]!)
const is_almost_solved = computed(() => current_puzzle.value.found_words.length >= current_puzzle.value.answer_word_list.length - 1)

const tiles = ref<Array<{ letter: string; count: number; is_locked: boolean }>>(
    current_puzzle.value.letters.map((letter) => ({
        letter,
        count: 0,
        is_locked: false,
    }))
)

const answer_words_sorted = computed(() => current_puzzle.value.answer_word_list.toSorted())
const score = computed(() => current_puzzle.value.found_words.reduce((score, word) => score + get_score(word), 0))
const total_score = computed(() => current_puzzle.value.answer_word_list.reduce((score, word) => score + get_score(word), 0))
const found_words_el = useTemplateRef('found-words')
onMounted(() => {
    window.addEventListener('keydown', key_handler)
    set_settings()
    set_tile_counts()
    setTimeout(() => found_words_el.value?.scrollTo({ top: 0 }), 0)
})
onUnmounted(() => {
    window.removeEventListener('keydown', key_handler)
})

const hint = computed(() =>
    answer_words_sorted.value
        .toSorted((a, b) => a.length - b.length)
        .find((word) => !current_puzzle.value.found_words.includes(word))
        ?? ''
)
const is_hint_available = computed(() => (score.value >= total_score.value / 2) && !is_almost_solved.value)
const is_hint_enabled = ref(false)
const show_hint_dialog = ref(false)
function toggle_hint() {
    if (is_hint_enabled.value) {
        is_hint_enabled.value = false
    } else {
        show_hint_dialog.value = true
    }
}
function show_hint_from_dialog(): void {
    show_hint_dialog.value = false
    is_hint_enabled.value = true

    const updated_puzzle = { ...current_puzzle.value }
    updated_puzzle.hints_used++
    const new_my_puzzle_list = puzzles.my_puzzle_list.value.toSpliced(puzzles.current_puzzle_num.value, 1, updated_puzzle)
    puzzles.set_my_puzzle_list(new_my_puzzle_list)
}

const guess = ref<string>('')
function key_handler(ev: KeyboardEvent): void {
    if (ev.key === 'Shift') {
        shuffle_letters()
        return
    }

    if (ev.key === 'Backspace') {
        if (ev.ctrlKey) {
            clear_guess()
        } else {
            backspace_guess()
        }
        return
    }

    if (ev.key === 'Enter') {
        submit_guess()
        return
    }

    if (ev.repeat || ev.altKey || ev.ctrlKey || ev.metaKey) {
        return
    }

    const isLetter = /^[A-Za-z]$/.test(ev.key)
    if (isLetter) {
        guess.value += ev.key
        return
    }
}

const settings = ref({
    words_total: true,
    score_total: true,
    missing_words: true,
    tile_counts: true,
})
function set_settings(): void {
    const local_words_total = window.localStorage.getItem('words_total')
    if (local_words_total) {
        settings.value.words_total = JSON.parse(local_words_total)
    }

    const local_score_total = window.localStorage.getItem('score_total')
    if (local_score_total) {
        settings.value.score_total = JSON.parse(local_score_total)
    }

    const local_missing_words = window.localStorage.getItem('missing_words')
    if (local_missing_words) {
        settings.value.missing_words = JSON.parse(local_missing_words)
    }

    const local_tile_counts = window.localStorage.getItem('tile_counts')
    if (local_tile_counts) {
        settings.value.tile_counts = JSON.parse(local_tile_counts)
    }
}

function set_tile_counts(): void {
    const tile_counts: Record<string, number> = {}

    current_puzzle.value.answer_word_list.forEach((word) => {
        word.split('').forEach((letter) => {
            if (tile_counts[letter] !== undefined) {
                tile_counts[letter] += 1
            } else {
                tile_counts[letter] = 1
            }
        })
    })

    current_puzzle.value.found_words.forEach((word) => {
        word.split('').forEach((letter) => {
            if (tile_counts[letter] !== undefined) {
                tile_counts[letter] -= 1
            }
        })
    })

    tiles.value.forEach((tile) => {
        tile.count = tile_counts[tile.letter] ?? 0
    })
}

const hint_tile_counts = computed(() => {
    const tile_counts: Record<string, number>  = {}
    hint.value.split('').forEach((letter) => tile_counts[letter] = (tile_counts[letter] ?? 0) + 1)
    return tile_counts
})

const guess_tile_counts = computed(() => {
    const tile_counts: Record<string, number>  = {}
    guess.value.split('').forEach((letter) => tile_counts[letter] = (tile_counts[letter] ?? 0) + 1)
    return tile_counts
})

function get_score(word: string): number {
    const base_score = word.length * (word.length + 1) / 2
    return (is_pangram(word) ? base_score * 2 : base_score)
}

const popup_messages = ref<string[][]>([])
function show_stats(): void {
    popup(
        `${current_puzzle.value.answer_word_list.length - current_puzzle.value.found_words.length} word(s) remaining`,
        `${total_score.value - score.value} score remaining`,
    )
}

function is_pangram(word: string): boolean {
    return new Set(word.split('')).isSupersetOf(new Set(current_puzzle.value.letters))
}

function move_letter(old_index: number, spaces: number): void {
    const new_index = old_index + spaces
    if (new_index < 0 || new_index >= tiles.value.length) {
        return
    }

    const removed = tiles.value.splice(old_index, 1)
    const tile = removed[0]!
    tiles.value.splice(new_index, 0, tile)
}

function shuffle_letters(): void {
    for (let i = tiles.value.length - 1; i > 0; i--) {
        if (tiles.value[i]?.is_locked) {
            continue
        }

        let j = Math.floor(Math.random() * (i + 1))
        if (tiles.value[j]?.is_locked) {
            continue
        }

        let temp = tiles.value[i]
        tiles.value[i] = tiles.value[j]!
        tiles.value[j] = temp!
    }
}

function clear_guess(): void {
    guess.value = ''
}

function backspace_guess(): void {
    guess.value = guess.value.slice(0, -1)
}

const last_guess = ref<string>('')
function submit_guess(): void {
    if (guess.value === '') {
        // Re-fill the last submission.
        guess.value = last_guess.value
        return
    }

    last_guess.value = guess.value
    guess.value = ''

    if (last_guess.value.length < props.min_len) {
        popup(last_guess.value.toLocaleUpperCase(), `Must be at least ${props.min_len} letters long`)
        return
    }

    if (!props.word_list.includes(last_guess.value)) {
        popup(last_guess.value.toLocaleUpperCase(), 'Not in word list')
        return
    }

    if (current_puzzle.value.found_words.includes(last_guess.value)) {
        popup(last_guess.value.toLocaleUpperCase(), 'Already found')
        return
    }

    const is_bad_input = last_guess.value.split('').some((letter) => !current_puzzle.value.letters.includes(letter))
    if (is_bad_input) {
        popup(last_guess.value.toLocaleUpperCase(), 'Must use listed letters')
        return
    }

    if (current_puzzle.value.game_mode === 'classic' && !last_guess.value.includes(current_puzzle.value.key_letter)) {
        popup(last_guess.value.toLocaleUpperCase(), 'Must contain key tile')
        return
    }

    if (current_puzzle.value.game_mode === 'scramble') {
        const letter_counts: Record<string, number> = {}
        current_puzzle.value.letters.forEach((letter) => letter_counts[letter] = (letter_counts[letter] ?? 0) + 1)

        const guess_letter_counts: Record<string, number> = {}
        const is_subset = last_guess.value.split('').every((letter) => {
            guess_letter_counts[letter] = (guess_letter_counts[letter] ?? 0) + 1
            return (guess_letter_counts[letter] <= (letter_counts[letter] ?? 0))
        })

        if (!is_subset) {
            popup(last_guess.value.toLocaleUpperCase(), 'Cannot reuse tiles in a word')
            return
        }
    }

    const updated_puzzle = { ...current_puzzle.value }
    updated_puzzle.found_words.push(last_guess.value)
    const new_my_puzzle_list = puzzles.my_puzzle_list.value.toSpliced(puzzles.current_puzzle_num.value, 1, updated_puzzle)
    puzzles.set_my_puzzle_list(new_my_puzzle_list)

    if (current_puzzle.value.found_words.length === current_puzzle.value.answer_word_list.length) {
        popup('All words found!')
    } else {
        popup(last_guess.value.toLocaleUpperCase(), `+${get_score(last_guess.value)}`)
    }

    is_hint_enabled.value = false
    set_tile_counts()
}

function popup(...text: string[]): void {
    popup_messages.value.push(text)
}
</script>



<template>
    <template v-if="is_hint_available">
        <GenericButton
            id="hint-btn"
            :class="{ 'hint': is_hint_enabled }"
            title="Hint"
            @click="toggle_hint()"
        >
            <FontAwesomeIcon icon="fa-solid fa-lightbulb" />
        </GenericButton>
    </template>

    <template v-if="show_hint_dialog">
        <GenericDialog
            :action_buttons="{ cancel: 'Cancel', affirmative: 'Show' }"
            @cancel="show_hint_dialog = false"
            @affirmative="show_hint_from_dialog()"
        >
            <p>Show the tiles used for one word?</p>
        </GenericDialog>
    </template>
    
    <div id="word-box">
        <Stats @click="show_stats()"
            :words="current_puzzle.found_words.length"
            :has_words_total="settings.words_total"
            :words_total="current_puzzle.answer_word_list.length"
            :score="score"
            :has_score_total="settings.score_total"
            :score_total="total_score"
        />

        <div ref="found-words" id="found-words">
            <template v-for="word in answer_words_sorted" :key="word">
                <template v-if="current_puzzle.found_words.includes(word)">
                    <Answer
                        :found_word="word"
                        :is_pangram="is_pangram(word)"
                        :is_flash_in="word === last_guess"
                        :guess="guess"
                    />
                </template>
                <template v-else-if="settings.missing_words">
                    <div class="text-block">
                        ???
                    </div>
                </template>
            </template>
        </div>

        <DynamicPopup
            :messages="popup_messages"
        />
    </div>

    <div id="input">
        <template v-for="letter in guess">
            <GuessLetter
                :letter="letter"
                :is_key="current_puzzle.game_mode === 'classic' && letter === current_puzzle.key_letter"
                :is_invalid="!current_puzzle.letters.includes(letter)"
            />
        </template>

        <div id="cursor"></div>
    </div>

    <div id="tiles">
        <template v-for="(tile, index) in tiles" :key="tile.letter">
            <Tile
                :letter="tile.letter"
                :is_key_letter="current_puzzle.game_mode === 'classic' && tile.letter === current_puzzle.key_letter"
                :count="tile.count"
                :guess_count="guess_tile_counts[tile.letter] ?? 0"
                :is_hint_enabled="is_hint_enabled"
                :hint_count="hint_tile_counts[tile.letter] ?? 0"
                :is_locked="tile.is_locked"
                :has_tile_counts="settings.tile_counts"
                :index="index"
                @click="guess += tile.letter"
                @drag="(spaces) => move_letter(index, spaces)"
                @hold="tile.is_locked = !tile.is_locked"
            />
        </template>
    </div>

    <div id="actions">
        <ActionButton title="Shuffle tiles (Shift)" icon="shuffle" @click="shuffle_letters()" />
        <ActionButton title="Clear (Ctrl + Backspace)" icon="trash-can" @click="clear_guess()" />
        <ActionButton title="Backspace" icon="delete-left" @click="backspace_guess()" />
        <ActionButton title="Submit word (Enter)" icon="circle-chevron-right" @click="submit_guess()" />
    </div>
</template>



<style scoped>
#hint-btn {
    position: absolute;
    top: 4px;
    left: 4px;

    width: 30px;
    height: 30px;
    font-size: large;

    &.hint {
        color: var(--hint);
    }
}

#word-box {
    position: relative;
    display: flex;
    flex-flow: column nowrap;
    justify-content: center;
    align-items: center;
}

#found-words {
    width: calc(var(--total-width) - 30px);
    height: 240px;
    overflow-y: auto;
    border-radius: var(--roundness);
    outline: 2px solid var(--border-color);
    padding: 15px;

    display: flex;
    flex-flow: row wrap;
    justify-content: flex-start;
    align-items: flex-start;
    align-content: flex-start;
}

#score {
    position: absolute;
    width: 100%;
    height: 0;
    top: 0;
    display: flex;
    flex-flow: column nowrap;
    justify-content: center;
    align-items: center;

    div {
        width: max-content;
        color: var(--off-white);
        background-color: var(--border-color);
        padding: 5px 8px;
        border-radius: var(--roundness);
    }
}

#input {
    margin: 20px;
    display: flex;
    flex-flow: row nowrap;
    justify-content: center;
    align-items: center;
    gap: 2px;
}

#cursor {
    height: 45px;
    width: 3px;
    margin: 0 -1px;
    border-radius: 2px;
    background-color: var(--muted);
}

#tiles {
    touch-action: none;
    overscroll-behavior: none;
    width: var(--total-width);

    display: flex;
    flex-flow: row nowrap;
    justify-content: center;
    align-items: center;
    gap: var(--gap-size);
}

#actions {
    width: var(--total-width);

    display: flex;
    flex-flow: row nowrap;
    justify-content: center;
    align-items: center;
    gap: var(--gap-size);
}
</style>
