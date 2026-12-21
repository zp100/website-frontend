<script setup lang="ts">
import { computed } from 'vue'
import ProgressBar from './ProgressBar.vue'

const props = defineProps<{
    words: number
    has_words_total: boolean
    words_total: number
    score: number
    has_score_total: boolean
    score_total: number
}>()
const percent = computed(() => Math.floor(100 * props.score / props.score_total))
</script>



<template>
    <div id="stats">
        <div class="popup">
            <div>
                Words:
                <span :class="{ full: percent === 100 }">
                    {{ words }}<template v-if="has_words_total">/{{ words_total }}</template>
                </span>
            </div>

            <div class="separator">
               &middot;
            </div>

            <div>
                Score:
                <span :class="{ full: percent === 100 }">
                    {{ score }}<template v-if="has_score_total">/{{ score_total }}</template>
                </span>
            </div>

            <template v-if="has_score_total">
                <ProgressBar :percent="percent" />
            </template>
        </div>
    </div>
</template>



<style scoped>
#stats {
    position: absolute;
    width: 100%;
    height: 0;
    display: flex;
    flex-flow: column nowrap;
    justify-content: center;
    align-items: center;

    top: 0;
    cursor: pointer;
}

.full {
    color: lime;
}
</style>
