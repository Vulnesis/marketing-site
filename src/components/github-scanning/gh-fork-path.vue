<script setup lang="ts">
// The hero visual on /features/github-scanning: one fork pull request through
// acme/web, the layer it crosses at each step and the rule that stops it there.
// Each step opens to its rule name and fix. Data: GH_FORK_PATH in @shared/github-scanning.
import { computed, ref } from 'vue'
import { GH_FORK_PATH, GH_FORK_PATH_SUMMARY, ghRule } from '@shared/github-scanning'

const open = ref<number>(1)

const steps = computed(() => GH_FORK_PATH.map((s, i) => {
    const rule = ghRule(s.ruleId)

    return { ...s, n: i + 1, title: rule?.title ?? s.ruleId, severity: rule?.severity ?? 'Low', last: i === GH_FORK_PATH.length - 1 }
}))

const toggle = (i: number): void => {
    open.value = open.value === i ? -1 : i
}
</script>

<template>
    <figure
        class="ghp"
        aria-label="The path of a fork pull request through acme/web, and the rule that flags each step"
    >
        <div class="ghp__bar">
            <span class="ghp__pr">
                <svg
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                ><circle
                    cx="4"
                    cy="3.5"
                    r="1.8"
                /><circle
                    cx="4"
                    cy="12.5"
                    r="1.8"
                /><circle
                    cx="12"
                    cy="12.5"
                    r="1.8"
                /><path d="M4 5.3v5.4M12 10.7V7a3 3 0 0 0-3-3H7.5M9 2.4 7.4 4 9 5.6" /></svg>
                Pull request 214 from a fork
            </span>
            <span class="ghp__repo">acme/web · public</span>
        </div>
        <p class="ghp__cap">
            Where the pull request code goes, and the rule at each step
        </p>
        <ol class="ghp__list">
            <li
                v-for="(s, i) in steps"
                :key="s.ruleId"
                class="ghp__step"
            >
                <div
                    class="ghp__rail"
                    aria-hidden="true"
                >
                    <span
                        class="ghp__dot"
                        :class="`sev-${s.severity.toLowerCase()}`"
                    >{{ s.n }}</span>
                    <span
                        v-if="!s.last"
                        class="ghp__line"
                    />
                </div>
                <button
                    type="button"
                    class="ghp__card"
                    :class="{ 'is-open': open === i }"
                    :aria-expanded="open === i ? 'true' : 'false'"
                    :aria-controls="`ghp-fix-${i}`"
                    @click="toggle(i)"
                >
                    <span class="ghp__head">
                        <span class="ghp__layer">{{ s.layer }}</span>
                        <span class="ghp__id">
                            {{ s.ruleId }}
                            <span
                                class="ghp__sev"
                                :class="`sev-${s.severity.toLowerCase()}`"
                            >{{ s.severity }}</span>
                        </span>
                    </span>
                    <span class="ghp__event">{{ s.event }}</span>
                    <code class="ghp__evidence">{{ s.evidence }}</code>
                    <span
                        v-show="open === i"
                        :id="`ghp-fix-${i}`"
                        class="ghp__fix"
                    >
                        <span class="ghp__rule">{{ s.title }}</span>
                        <span><strong>Fix: </strong>{{ s.fix }}</span>
                    </span>
                </button>
            </li>
        </ol>
        <figcaption class="ghp__gate">
            <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 18 18"
            ><circle
                cx="9"
                cy="9"
                r="8"
                class="ghp__x-bg"
            /><path
                d="M6 6l6 6M12 6l-6 6"
                class="ghp__x"
            /></svg>
            <span class="ghp__gate-text">
                <span><code>vulnesis gha audit</code> failed: {{ GH_FORK_PATH_SUMMARY }}</span>
                <span class="ghp__gate-sub">As a required status check, it blocks the merge until it passes.</span>
            </span>
            <span class="ghp__exit">exit 1</span>
        </figcaption>
    </figure>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.ghp {
    margin: 0;
    background: var(--vx-ink-2);
    border: 1px solid mk.bone(16%);
    border-radius: 16px;
    overflow: hidden;
    color: var(--vx-bone);
    text-align: left;
}

.ghp__bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    padding: 16px 22px;
    border-bottom: 1px solid mk.bone(12%);
}

.ghp__pr {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    color: var(--vx-white);

    svg { fill: none; stroke: var(--vx-mint); stroke-width: 1.4; }
}

.ghp__repo, .ghp__cap, .ghp__layer, .ghp__id, .ghp__sev, .ghp__exit {
    font-family: mk.$mono;
}

.ghp__repo { font-size: 12px; color: mk.$on-dark-faint; }

.ghp__cap {
    margin: 0;
    padding: 14px 22px 4px;
    font-size: 11px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: mk.$on-dark-faint;
}

.ghp__list {
    list-style: none;
    margin: 0;
    padding: 6px 22px 10px;
}

.ghp__step { display: flex; gap: 14px; align-items: stretch; }

.ghp__rail {
    flex: 0 0 26px;
    display: flex;
    flex-direction: column;
    align-items: center;
}

.ghp__dot {
    width: 26px;
    height: 26px;
    margin-top: 12px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-ink);
}

.ghp__line {
    flex: 1 1 auto;
    width: 2px;
    min-height: 10px;
    background: mk.bone(22%);
}

.sev-critical { background: var(--vx-coral); }
.sev-high { background: var(--vx-sand-amber); }
.sev-medium { background: var(--vx-sand); }
.sev-low { background: var(--vx-bone); }

.ghp__card {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 8px 0 12px;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid mk.bone(14%);
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;

    &.is-open { background: mk.mint(6%); border-color: mk.mint(45%); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 2px; }
}

.ghp__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
}

.ghp__layer { font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--vx-mint); }
.ghp__id { display: inline-flex; gap: 8px; align-items: center; font-size: 12px; color: mk.bone(70%); }

.ghp__sev {
    font-size: 10.5px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    padding: 2px 8px;
    border-radius: 6px;
    color: var(--vx-ink);
}

.ghp__event { font-size: 14.5px; line-height: 1.45; color: var(--vx-white); }

.ghp__evidence {
    display: block;
    font-family: mk.$mono;
    font-size: 12px;
    line-height: 1.6;
    color: mk.bone(80%);
    background: var(--vx-ink);
    border-radius: 6px;
    padding: 6px 10px;
    white-space: pre-wrap;
    word-break: break-word;
}

.ghp__fix {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-top: 8px;
    border-top: 1px solid mk.bone(14%);
    font-size: 13px;
    line-height: 1.5;
    color: mk.$on-dark-body;

    strong { font-weight: 600; color: var(--vx-mint); }
}

.ghp__rule { font-weight: 600; color: var(--vx-white); }

.ghp__gate {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    padding: 14px 22px;
    background: color-mix(in srgb, var(--vx-coral) 8%, transparent);
    border-top: 1px solid color-mix(in srgb, var(--vx-coral) 35%, transparent);
    font-size: 14px;
    color: var(--vx-white);

    code { font-family: mk.$mono; font-size: 13px; }
}

.ghp__x-bg { fill: var(--vx-coral); }
.ghp__x { stroke: var(--vx-ink); stroke-width: 1.8; stroke-linecap: round; }

.ghp__gate-text { display: flex; flex-direction: column; gap: 1px; flex: 1 1 200px; min-width: 0; }
.ghp__gate-sub { font-size: 12.5px; color: mk.$on-dark-faint; }
.ghp__exit { font-size: 12px; color: mk.$on-dark-faint; }
</style>
