<script setup lang="ts">
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { onMounted, provide, ref } from 'vue'
import GenericButton from './components/GenericButton.vue'
import Menu from './components/menu/Menu.vue'
import PuzzleInterface from './components/puzzle/PuzzleInterface.vue'
import Spinner from './components/Spinner.vue'
import { puzzles_key, sample, sleep, type GameMode, type Puzzle } from './util'
import GenericDialog from './components/GenericDialog.vue'

const is_loaded = ref(false)
onMounted(async () => {
    document.title = 'Pangrams'
    await setup()
    set_current_puzzle_num(my_puzzle_list.value.length - 1)
    is_loaded.value = true
})

const show_menu = ref(false)
const show_create_fail_dialog = ref(false)
type WordListResponse = {
    min_len: number
    word_list: string[]
}
const word_list_response = ref<WordListResponse>({
    // Dummy values, will get overwritten.
    min_len: 0,
    word_list: [],
})
async function setup(): Promise<void> {
    const local_word_list_response = window.localStorage.getItem('word_list_response')
    const local_my_puzzle_list = window.localStorage.getItem('my_puzzle_list')
    if (local_word_list_response && local_my_puzzle_list) {
        word_list_response.value = JSON.parse(local_word_list_response)
        my_puzzle_list.value = JSON.parse(local_my_puzzle_list)

        // Default to "Classic" for puzzles created before game modes were added.
        my_puzzle_list.value.forEach((puzzle) => puzzle.game_mode ??= 'classic')

        if (my_puzzle_list.value.length >= 1) {
            return
        }
    }

    await fetch_word_list()
    await create_puzzle()
}

async function fetch_word_list(): Promise<void> {
    const api_url = import.meta.env.VITE_BACKEND_URL
    const word_list_url = `${api_url}/pangrams/word_list`
    const response = await fetch(word_list_url)
    word_list_response.value = await response.json()
    window.localStorage.setItem('word_list_response', JSON.stringify(word_list_response.value))
}

const my_puzzle_list = ref<Puzzle[]>([])
function set_my_puzzle_list(list: Puzzle[]): void {
    my_puzzle_list.value = list;
    window.localStorage.setItem('my_puzzle_list', JSON.stringify(my_puzzle_list.value))
}
const current_puzzle_num = ref(0)
function set_current_puzzle_num(num: number): void {
    current_puzzle_num.value = num;
}
async function create_puzzle(game_mode: GameMode = 'classic', tile_count = 7, word_count = 50, tile_set: string[] = []): Promise<void> {
    is_loaded.value = false

    const puzzle_list = (tile_set.length > 0 ? [ tile_set ] : get_puzzle_list(tile_count, game_mode === 'classic'))
    const puzzle_word_count = (tile_set.length > 0 ? undefined : word_count)

    let new_puzzle: Puzzle
    switch (game_mode) {
        case 'classic':
            new_puzzle = await get_classic_puzzle(puzzle_list, puzzle_word_count)
            break

        case 'unlocked':
            new_puzzle = await get_unlocked_puzzle(puzzle_list, puzzle_word_count)
            break

        case 'scramble':
            new_puzzle = await get_scramble_puzzle(puzzle_list, puzzle_word_count)
            break
    }

    if (new_puzzle.answer_word_list.length > 0) {
        set_my_puzzle_list(my_puzzle_list.value.concat(new_puzzle))
        set_current_puzzle_num(my_puzzle_list.value.length - 1)
    } else {
        show_create_fail_dialog.value = true
    }

    is_loaded.value = true
}
provide(puzzles_key, {
    my_puzzle_list,
    set_my_puzzle_list,
    current_puzzle_num,
    set_current_puzzle_num,
    create_puzzle,
})

function get_puzzle_list(tile_count: number, allow_duplicate_tiles: boolean): string[][] {
    const valid_puzzles: Set<string[]> = new Set()
    word_list_response.value.word_list.forEach((word) => {
        if (word.endsWith('ed') || word.endsWith('ing') || word.endsWith('s')) {
            return
        }

        const letters = new Set(word.split(''))
        const puzzle = Array.from(letters)
        if (letters.size === tile_count && (allow_duplicate_tiles || puzzle.length === tile_count)) {
            puzzle.sort()
            valid_puzzles.add(puzzle)
        }
    })

    return Array.from(valid_puzzles)
}

async function get_classic_puzzle(puzzle_list: string[][], word_count?: number): Promise<Puzzle> {
    while (true) {
        await sleep(0)

        const try_letters = sample(puzzle_list)
        const letters_set = new Set(try_letters)
        const try_key_letter = sample(try_letters)
        const try_answer_word_list = word_list_response.value.word_list.filter(
            (word) => is_valid_classic(word, letters_set, try_key_letter)
        )

        if (
            word_count === undefined ||
            (try_answer_word_list.length >= word_count / 2 && try_answer_word_list.length <= word_count)
        ) {
            return {
                game_mode: 'classic',
                letters: try_letters,
                key_letter: try_key_letter,
                answer_word_list: try_answer_word_list,
                found_words: [],
            }
        }
    }
}

async function get_unlocked_puzzle(puzzle_list: string[][], word_count?: number): Promise<Puzzle> {
    while (true) {
        await sleep(0)

        const try_letters = sample(puzzle_list)
        const letters_set = new Set(try_letters)
        const try_answer_word_list = word_list_response.value.word_list.filter(
            (word) => is_valid_unlocked(word, letters_set)
        )

        if (
            word_count === undefined ||
            (try_answer_word_list.length >= word_count / 2 && try_answer_word_list.length <= word_count)
        ) {
            return {
                game_mode: 'unlocked',
                letters: try_letters,
                answer_word_list: try_answer_word_list,
                found_words: [],
            }
        }
    }
}

async function get_scramble_puzzle(puzzle_list: string[][], word_count?: number): Promise<Puzzle> {
    while (true) {
        await sleep(0)

        const try_letters = sample(puzzle_list)
        const letters_set = new Set(try_letters)
        const try_answer_word_list = word_list_response.value.word_list.filter(
            (word) => is_valid_scramble(word, letters_set)
        )

        if (
            word_count === undefined ||
            (try_answer_word_list.length >= word_count / 2 && try_answer_word_list.length <= word_count)
        ) {
            return {
                game_mode: 'scramble',
                letters: try_letters,
                answer_word_list: try_answer_word_list,
                found_words: [],
            }
        }
    }
}

function is_valid_classic(word: string, letters: Set<string>, key_letter: string): boolean {
    const word_letters = new Set(word.split(''))
    return (word_letters.has(key_letter) && word_letters.isSubsetOf(letters))
}

function is_valid_unlocked(word: string, letters: Set<string>): boolean {
    const word_letters = new Set(word.split(''))
    return word_letters.isSubsetOf(letters)
}

function is_valid_scramble(word: string, letters: Set<string>): boolean {
    const word_letters = new Set(word.split(''))
    return (word_letters.size === word.length && word_letters.isSubsetOf(letters))
}
</script>



<template>
    <div id="game">
        <template v-if="show_create_fail_dialog">
            <GenericDialog
                :action_buttons="{ cancel: 'Okay' }"
                @cancel="show_create_fail_dialog = false"
            >
                <p>Failed to create a puzzle from the given tiles.</p>
            </GenericDialog>
        </template>

        <template v-else-if="show_menu">
            <Menu @close="show_menu = false" />
        </template>

        <template v-else-if="is_loaded">
            <GenericButton
                id="menu-btn"
                title="Menu"
                @click="show_menu = true"
            >
                <FontAwesomeIcon icon="fa-solid fa-bars" />
            </GenericButton>

            <PuzzleInterface
                :min_len="word_list_response.min_len"
                :word_list="word_list_response.word_list"
            />
        </template>

        <template v-else>
            <Spinner />
        </template>
    </div>
</template>



<style>
:root {
    --off-black: #111;
    --bg-color: #222;
    --border-color: #333;
    --muted: #666;
    --off-white: #ccc;
    --temporary: #0cf;
    --hint: #f6f;
    --separator-gap-size: 6px;

    --gap-size: 4px;
    --total-width: 350px;
    --roundness: 2px;
    --button-unit: calc((var(--total-width) - 6 * var(--gap-size)) / 7);
    --guess-font-size: xx-large;
    --button-font-size: x-large;

    font-family: Arial, Helvetica, sans-serif;
}

#game {
    width: 100svw;
    height: 100svh;
    background-color: var(--off-black);
    display: flex;
    flex-flow: column nowrap;
    justify-content: center;
    align-items: center;
    gap: 20px;
}

#menu-btn {
    position: absolute;
    top: 4px;
    right: 4px;

    width: 30px;
    height: 30px;
    font-size: large;
}

.popup {
    width: max-content;
    color: var(--off-white);
    background-color: var(--border-color);
    padding: 5px 8px;
    border-radius: var(--roundness);

    display: flex;
    flex-flow: row nowrap;
    align-items: center;
    gap: var(--separator-gap-size);
    cursor: pointer;
}

.separator {
    color: var(--muted);
}

.text-block {
    margin: 5px;
    padding: 1px 3px;
    border-radius: var(--roundness);
    color: var(--muted);
}

.menu-button {
    padding: 5px 10px;
    font-size: medium;

    &.full {
        width: 100%;
    }
}
</style>
