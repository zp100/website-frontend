import type { InjectionKey, Ref } from "vue"

export type GameMode = 'classic' | 'unlocked' | 'scramble'
export type Puzzle = {
    letters: string[]
    answer_word_list: string[]
    found_words: string[]
    hints_used: number
} & (
    {
        game_mode: 'classic'
        key_letter: string
    } | {
        game_mode: 'unlocked'
    } | {
        game_mode: 'scramble'
    }
)

let timeout_id: number
export function autoTimeout(setHandler: () => void, resetHandler: () => void, timeout: number, long_reset = false): void {
    clearTimeout(timeout_id)
    resetHandler()

    function set(): void {
        setHandler()
        timeout_id = setTimeout(() => resetHandler(), timeout)
    }

    if (long_reset) {
        setTimeout(set, 0)
    } else {
        document.body.clientHeight
        set()
    }
}

export function sample<T>(items: T[]): T {
    const index = Math.floor(Math.random() * items.length)
    return items[index]!
}

export async function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

export const puzzles_key: InjectionKey<{
    my_puzzle_list: Ref<Puzzle[]>
    set_my_puzzle_list: (list: Puzzle[]) => void
    current_puzzle_num: Ref<number>
    set_current_puzzle_num: (num: number) => void
    create_puzzle: (game_mode?: GameMode, tile_count?: number, word_count?: number, tile_set?: string[]) => Promise<void>
}> = Symbol()
