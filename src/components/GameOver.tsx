import { onCleanup, onMount, createSignal, Show } from "solid-js";
import type { MatchState, GameConfig } from "./common";
import { t } from "./i18n";

interface GameOverProps {
  matchState: MatchState;
  config: GameConfig;
  newGame: Function;
  onUndo?: () => void;
}
export default function GameOver(props: GameOverProps) {
  const [countdown, setCountdown] = createSignal(5);
  let autoRestartTimer: ReturnType<typeof setTimeout> | undefined;
  let countdownInterval: ReturnType<typeof setInterval> | undefined;

  const winnerName = () =>
    props.matchState.player1.score > props.matchState.player2.score
      ? props.matchState.player1.name
      : props.matchState.player2.name;

  const leftScore = () =>
    props.matchState.swapped
      ? { score: props.matchState.player2.score, testid: "player2-score" }
      : { score: props.matchState.player1.score, testid: "player1-score" };

  const rightScore = () =>
    props.matchState.swapped
      ? { score: props.matchState.player1.score, testid: "player1-score" }
      : { score: props.matchState.player2.score, testid: "player2-score" };

  const startNewGame = () => {
    // Clear timers if they exist
    if (autoRestartTimer) clearTimeout(autoRestartTimer);
    if (countdownInterval) clearInterval(countdownInterval);
    props.newGame();
  };

  const undoWin = () => {
    if (autoRestartTimer) clearTimeout(autoRestartTimer);
    if (countdownInterval) clearInterval(countdownInterval);
    props.onUndo?.();
  };

  const handleKeyUp = (ev: KeyboardEvent) => {
    ev.preventDefault();
    if (
      props.onUndo &&
      (ev.key === props.config.player1CorrectionKey ||
        ev.key === props.config.player2CorrectionKey ||
        ev.key === props.config.scoreCorrectionKey)
    ) {
      undoWin();
      return;
    }
    startNewGame();
  };

  onMount(() => {
    document.addEventListener("keyup", handleKeyUp);
    
    // Only start auto-restart timer if enabled in config
    if (props.config.autoRestart) {
      autoRestartTimer = setTimeout(() => {
        startNewGame();
      }, 5000);
      
      // Start countdown display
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
    document.removeEventListener("keyup", handleKeyUp);
    if (autoRestartTimer) clearTimeout(autoRestartTimer);
    if (countdownInterval) clearInterval(countdownInterval);
  });

  return (
    <div
      class="max-w-5xl mx-auto px-4 mb-96 text-white"
      data-testid="game-end-screen"
    >
      <header class="w-full flex justify-center text-center pt-20">
        <h1
          class="text-7xl font-normal font-sports tracking-wider"
          data-testid="winner-text"
        >
          {t(props.config.language, "wins", { name: winnerName() })}
        </h1>
      </header>
      <div class="flex justify-center w-full text-center mt-6">
        <h4 class="text-4xl font-normal font-sports px-4 border-b-4 border-black pb-2 tracking-wider">
          {t(props.config.language, "finalScore")}
        </h4>
      </div>
      <section class="flex px-4 max-w-2xl -mt-12 mx-auto justify-center space-x-8 font-bold">
        <div class="text-[22rem] font-seven" data-testid={leftScore().testid}>
          {leftScore().score}
        </div>
        <div class="text-[22rem] font-seven">-</div>
        <div class="text-[22rem] font-seven" data-testid={rightScore().testid}>
          {rightScore().score}
        </div>
      </section>
      <Show when={props.config.autoRestart}>
        <section class="mt-2 flex w-full justify-center">
          <h6 class="font-mono font-bold uppercase text-2xl text-center">
            {t(props.config.language, "autoRestartIn", { seconds: countdown() })}
            <br />
            <span class="text-lg">{t(props.config.language, "pressAnyKeyNow")}</span>
          </h6>
        </section>
      </Show>
      <Show when={!props.config.autoRestart}>
        <section class="mt-2 flex w-full justify-center">
          <h6 class="font-mono font-bold uppercase text-2xl text-center">
            {t(props.config.language, "pressAnyKeyNewGame")}
          </h6>
        </section>
      </Show>
      <section class="mx-auto mt-2 px-8 flex flex-wrap justify-center gap-4">
        <Show when={props.onUndo}>
          <button
            class="font-mono text-2xl uppercase bg-yellow-400 text-black border-t-0 border-l-0 border-b-4 border-r-4 border-black px-8 py-2 font-bold active:border-b-0 active:border-r-0 active:border-t-4 active:border-l-4 selectable cursor-pointer"
            onClick={undoWin}
            data-testid="undo-win-button"
          >
            {t(props.config.language, "undoLastPoint")}
          </button>
        </Show>
        <button
          class="font-mono text-2xl uppercase bg-white text-black border-t-0 border-l-0 border-b-4 border-r-4 border-black px-8 py-2 font-bold active:border-b-0 active:border-r-0 active:border-t-4 active:border-l-4 selectable cursor-pointer"
          onClick={startNewGame}
          data-testid="new-game-button"
        >
          {t(props.config.language, "newGame")}
        </button>
      </section>
    </div>
  );
}
