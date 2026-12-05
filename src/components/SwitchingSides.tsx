import { type Setter, Show, onMount, onCleanup, createSignal } from "solid-js";
import type { SetStoreFunction } from "solid-js/store";
import { GameMode, type MatchState, type GameConfig } from "./common";
import ThankYou from "./ThankYou";
import { defaultLanguage, t } from "./i18n";

interface SwitchingSidesProps {
  setMode: Setter<GameMode>;
  isBeforeMatch?: boolean;
  setMatchState?: SetStoreFunction<MatchState>;
  config?: GameConfig;
}
export default function SwitchingSides(props: SwitchingSidesProps) {
  const [countdown, setCountdown] = createSignal(3);
  let autoRestartTimer: ReturnType<typeof setTimeout> | undefined;
  let countdownInterval: ReturnType<typeof setInterval> | undefined;

  const handleSwapSides = () => {
    if (props.setMatchState) {
      props.setMatchState((state) => ({ ...state, swapped: !state.swapped }));
    }
  };

  const startGame = () => {
    if (autoRestartTimer) clearTimeout(autoRestartTimer);
    if (countdownInterval) clearInterval(countdownInterval);
    props.setMode(GameMode.Game);
  };

  onMount(() => {
    if (props.config?.autoRestart) {
      autoRestartTimer = setTimeout(() => {
        startGame();
      }, 3000);

      countdownInterval = setInterval(() => {
        setCountdown((prev) => {
          const next = prev - 1;
          if (next <= 0) {
            clearInterval(countdownInterval);
            return 0;
          }
          return next;
        });
      }, 1000);
    }
  });

  onCleanup(() => {
    if (autoRestartTimer) clearTimeout(autoRestartTimer);
    if (countdownInterval) clearInterval(countdownInterval);
  });

  return (
    <div
      class="max-w-5xl mx-auto px-4 mb-96 text-white"
      data-testid="switch-sides-screen"
    >
      <header class="w-full flex justify-center text-center pt-20">
        <h1
          class="text-7xl font-normal font-sports tracking-wider"
          data-testid="winner-text"
        >
          {t(props.config?.language ?? defaultLanguage, "switchEnds")}
        </h1>
      </header>
      <div class="flex justify-center w-full text-center mt-6">
        <h4 class="text-2xl font-normal font-sports px-4 pb-2 tracking-wider">
          {t(props.config?.language ?? defaultLanguage, "timeToSwitchEnds")}
        </h4>
      </div>
      <section class="mt-15 flex w-full justify-center">
        <h6 class="font-mono font-bold uppercase text-2xl text-center">
          <Show when={props.config?.autoRestart} fallback={
            <Show
              when={props.isBeforeMatch}
              fallback={t(props.config?.language ?? defaultLanguage, "pressAnyKeyNextGame")}
            >
              {t(props.config?.language ?? defaultLanguage, "pressAnyKeyStartNewMatch")}
            </Show>
          }>
            {t(props.config?.language ?? defaultLanguage, "autoStartingIn", { seconds: countdown() })}
            <br />
            <span class="text-lg">
              {t(props.config?.language ?? defaultLanguage, "pressAnyKeyNow")}
            </span>
          </Show>
        </h6>
      </section>
      <section class="mx-auto mt-2 px-8 flex justify-center gap-4">
        <Show when={props.setMatchState}>
          <button
            class="font-mono text-2xl uppercase bg-yellow-400 text-black border-t-0 border-l-0 border-b-4 border-r-4 border-black px-8 py-2 font-bold active:border-b-0 active:border-r-0 active:border-t-4 active:border-l-4 selectable"
            onClick={handleSwapSides}
            data-testid="swap-sides-button"
          >
            {t(props.config?.language ?? defaultLanguage, "swapSides")}
          </button>
        </Show>
        <button
          class="font-mono text-2xl uppercase bg-white text-black border-t-0 border-l-0 border-b-4 border-r-4 border-black px-8 py-2 font-bold active:border-b-0 active:border-r-0 active:border-t-4 active:border-l-4 selectable"
          onClick={startGame}
          data-testid="start-game-button"
        >
          <Show
            when={props.isBeforeMatch}
            fallback={t(props.config?.language ?? defaultLanguage, "startGame")}
          >
            {t(props.config?.language ?? defaultLanguage, "startMatch")}
          </Show>
        </button>
      </section>
      <div class="mt-8 text-white container max-w-2xl mx-auto">
        <ThankYou />
      </div>
    </div>
  );
}
