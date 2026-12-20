import { createSignal, createEffect, Switch, Match, onMount, onCleanup, Show } from "solid-js";
import { createStore } from "solid-js/store";
import {
  GameMode,
  type MatchState,
  type GameConfig,
  defaultGameConfig,
} from "./common";
import PlayingGame from "./PlayingGame";
import GameOver from "./GameOver";
import SwitchingSides from "./SwitchingSides";
import MatchOver from "./MatchOver";
import Setup from "./Setup";
import Menu from "./Menu";
import { defaultLanguage, normalizeLanguage, t, type Language } from "./i18n";
import { soundService } from "./SoundService";
import { BacklogService } from "./BacklogService";

// TODO: make option to download match data
// TODO: load initial config from localStorage
//

export default function Game() {
  const [mode, setMode] = createSignal<GameMode>(GameMode.Game);
  const [soundUnlocked, setSoundUnlocked] = createSignal<boolean>(
    soundService.isAudioUnlocked(),
  );
  const [matchState, setMatchState] = createStore<MatchState>({
    player1: {
      name: t(defaultLanguage, "player1Default"),
      score: 0,
      games: 0,
    },
    player2: {
      name: t(defaultLanguage, "player2Default"),
      score: 0,
      games: 0,
    },
    // A game is an object with keys winner, player1score, and player2score
    gameLog: [],
    swapped: false,
    initialServer: undefined,
  });
  const [config, setConfig] = createStore<GameConfig>({
    ...defaultGameConfig,
  });

  let backlogService: BacklogService | null = null;
  let switchSidesTimer: ReturnType<typeof setTimeout> | undefined;

  const clearSwitchSidesTimer = () => {
    if (switchSidesTimer) {
      clearTimeout(switchSidesTimer);
      switchSidesTimer = undefined;
    }
  };

  createEffect(() => {
    soundService.setLanguage(config.language);
  });

  const setLanguage = (lang: Language) => {
    const prevLang = config.language;
    const nextConfig = { ...config, language: lang };
    setConfig("language", lang);
    if (globalThis.localStorage) {
      localStorage.setItem("config", JSON.stringify(nextConfig));
    }
    setMatchState((state) => ({
      ...state,
      player1: {
        ...state.player1,
        name:
          state.player1.name === t(prevLang, "player1Default")
            ? t(lang, "player1Default")
            : state.player1.name,
      },
      player2: {
        ...state.player2,
        name:
          state.player2.name === t(prevLang, "player2Default")
            ? t(lang, "player2Default")
            : state.player2.name,
      },
    }));
  };

  onMount(() => {
    const unsubscribeSound = soundService.onUnlockChange((unlocked) => {
      setSoundUnlocked(unlocked);
    });
    onCleanup(unsubscribeSound);

    if (globalThis.localStorage) {
      const loadedConfig = JSON.parse(localStorage.getItem("config") ?? "{}");
      let activeLang: Language = defaultLanguage;
      if (loadedConfig instanceof Object) {
        activeLang = normalizeLanguage(
          loadedConfig.language ?? defaultLanguage
        );
        setConfig({
          ...defaultGameConfig,
          ...loadedConfig,
          language: activeLang,
        });
      }
      const player1Name = localStorage.getItem("player1Name");
      const player2Name = localStorage.getItem("player2Name");
      const initialServer = localStorage.getItem("initialServer") as 'player1' | 'player2' | null;
      setMatchState((state) => ({
        ...state,
        player1: {
          ...state.player1,
          name: player1Name ?? t(activeLang, "player1Default"),
        },
        player2: {
          ...state.player2,
          name: player2Name ?? t(activeLang, "player2Default"),
        },
        initialServer: initialServer || state.initialServer,
      }));
    }
  });

  const newGame = () => {
    clearSwitchSidesTimer();
    setMatchState((state) => ({
      ...state,
      swapped: config.switchSides ? !state.swapped : state.swapped,
      player1: {
        ...state.player1,
        score: 0,
      },
      player2: {
        ...state.player2,
        score: 0,
      },
      lastScorer: undefined,
    }));
    if (config.switchSides && !config.autoRestart) {
      setMode(GameMode.SwitchingSides);
      switchSidesTimer = setTimeout(() => {
        switchSidesTimer = undefined;
        setMode(GameMode.Game);
      }, 3000);
    } else {
      setMode(GameMode.Game);
    }
  };
  const newMatch = () => {
    clearSwitchSidesTimer();
    // Swap sides before new match if switchSides is enabled
    if (config.switchSides) {
      setMatchState((state) => ({
        player1: {
          name: state.player1.name,
          score: 0,
          games: 0,
        },
        player2: {
          name: state.player2.name,
          score: 0,
          games: 0,
        },
        gameLog: [],
        swapped: !state.swapped, // Toggle swapped for new match
        initialServer: state.initialServer, // Preserve the previous initial server choice
        lastScorer: undefined,
      }));
      setMode(GameMode.SwitchingSidesBeforeMatch);
    } else {
      setMatchState((state) => ({
        player1: {
          name: state.player1.name,
          score: 0,
          games: 0,
        },
        player2: {
          name: state.player2.name,
          score: 0,
          games: 0,
        },
        gameLog: [],
        swapped: false,
        initialServer: state.initialServer, // Preserve the previous initial server choice
        lastScorer: undefined,
      }));
      setMode(GameMode.Game);
    }
  };

  const resetMatch = () => {
    clearSwitchSidesTimer();
    setMatchState((state) => ({
      player1: {
        name: state.player1.name,
        score: 0,
        games: 0,
      },
      player2: {
        name: state.player2.name,
        score: 0,
        games: 0,
      },
      gameLog: [],
      swapped: state.swapped,
      initialServer: state.initialServer,
      lastScorer: undefined,
    }));
    setMode(GameMode.Game);
  };

  const undoLastWin = () => {
    clearSwitchSidesTimer();
    const currentMode = mode();

    if (currentMode === GameMode.GameOver || currentMode === GameMode.MatchOver) {
      soundService.playCorrectionSound();
      setMatchState((state) => {
        const p1Won = state.player1.score > state.player2.score;
        return {
          ...state,
          gameLog: state.gameLog.slice(0, -1),
          player1: {
            ...state.player1,
            score: p1Won ? Math.max(0, state.player1.score - 1) : state.player1.score,
            games: p1Won ? Math.max(0, state.player1.games - 1) : state.player1.games,
          },
          player2: {
            ...state.player2,
            score: !p1Won ? Math.max(0, state.player2.score - 1) : state.player2.score,
            games: !p1Won ? Math.max(0, state.player2.games - 1) : state.player2.games,
          },
        };
      });
      setMode(GameMode.Game);
      return true;
    }

    if (
      (currentMode === GameMode.SwitchingSides ||
        (currentMode === GameMode.Game &&
          matchState.player1.score === 0 &&
          matchState.player2.score === 0)) &&
      matchState.gameLog.length > 0
    ) {
      soundService.playCorrectionSound();
      setMatchState((state) => {
        const lastGame = state.gameLog[state.gameLog.length - 1];
        if (!lastGame) return state;
        const p1Won = lastGame.player1Score > lastGame.player2Score;
        return {
          ...state,
          swapped: config.switchSides ? !state.swapped : state.swapped,
          gameLog: state.gameLog.slice(0, -1),
          player1: {
            ...state.player1,
            score: p1Won ? Math.max(0, lastGame.player1Score - 1) : lastGame.player1Score,
            games: p1Won ? Math.max(0, state.player1.games - 1) : state.player1.games,
          },
          player2: {
            ...state.player2,
            score: !p1Won ? Math.max(0, lastGame.player2Score - 1) : lastGame.player2Score,
            games: !p1Won ? Math.max(0, state.player2.games - 1) : state.player2.games,
          },
          lastScorer: undefined,
        };
      });
      setMode(GameMode.Game);
      return true;
    }

    return false;
  };

  const player1Scored = () => {
    setMatchState((state) => {
      const nextScore = state.player1.score + 1;

      if (matchState.swapped) {
        soundService.playScoreSound(state.player2.score, nextScore);
      } else {
        soundService.playScoreSound(nextScore, state.player2.score);
      }

      const needsInitialServer = !state.initialServer &&
        state.player1.score === 0 && state.player2.score === 0 &&
        state.player1.games === 0 && state.player2.games === 0;

      if (
        config.winningScore > 0 &&
        nextScore >= config.winningScore &&
        (!config.winByTwo || nextScore > state.player2.score + 1)
      ) {
        const nextGames = state.player1.games + 1;
        if (nextGames > config.matchLength / 2) {
          setMode(GameMode.MatchOver);
        } else {
          setMode(GameMode.GameOver);
        }
        setTimeout(() => soundService.playWinSound("player1"), 100);
        return {
          ...state,
          initialServer: needsInitialServer ? "player1" : state.initialServer,
          lastScorer: "player1",
          gameLog: [
            ...state.gameLog,
            {
              winner: state.player1,
              player1Score: nextScore,
              player2Score: state.player2.score,
            },
          ],
          player1: {
            ...state.player1,
            games: nextGames,
            score: nextScore,
          },
        };
      }
      return {
        ...state,
        initialServer: needsInitialServer ? "player1" : state.initialServer,
        lastScorer: "player1",
        player1: {
          ...state.player1,
          score: nextScore,
        },
      };
    });
  };

  const player2Scored = () => {
    setMatchState((state) => {
      const nextScore = state.player2.score + 1;

      if (matchState.swapped) {
        soundService.playScoreSound(nextScore, state.player1.score);
      } else {
        soundService.playScoreSound(state.player1.score, nextScore);
      }

      const needsInitialServer = !state.initialServer &&
        state.player1.score === 0 && state.player2.score === 0 &&
        state.player1.games === 0 && state.player2.games === 0;

      if (
        config.winningScore > 0 &&
        nextScore >= config.winningScore &&
        (!config.winByTwo || nextScore > state.player1.score + 1)
      ) {
        const nextGames = state.player2.games + 1;
        if (nextGames > config.matchLength / 2) {
          setMode(GameMode.MatchOver);
        } else {
          setMode(GameMode.GameOver);
        }
        setTimeout(() => soundService.playWinSound("player2"), 100);
        return {
          ...state,
          initialServer: needsInitialServer ? "player1" : state.initialServer,
          lastScorer: "player2",
          gameLog: [
            ...state.gameLog,
            {
              winner: state.player2,
              player1Score: state.player1.score,
              player2Score: nextScore,
            },
          ],
          player2: {
            ...state.player2,
            games: nextGames,
            score: nextScore,
          },
        };
      }
      return {
        ...state,
        initialServer: needsInitialServer ? "player1" : state.initialServer,
        lastScorer: "player2",
        player2: {
          ...state.player2,
          score: nextScore,
        },
      };
    });
  };

  const player1Correction = () => {
    if (matchState.player1.score === 0 && matchState.player2.score === 0 && matchState.gameLog.length > 0) {
      undoLastWin();
      return;
    }
    soundService.playCorrectionSound();
    setMatchState((state) => {
      const nextScore = state.player1.score - 1;
      if (nextScore < 0) {
        return state;
      }
      return {
        ...state,
        player1: {
          ...state.player1,
          score: nextScore,
        },
      };
    });
  };

  const player2Correction = () => {
    if (matchState.player1.score === 0 && matchState.player2.score === 0 && matchState.gameLog.length > 0) {
      undoLastWin();
      return;
    }
    soundService.playCorrectionSound();
    setMatchState((state) => {
      const nextScore = state.player2.score - 1;
      if (nextScore < 0) {
        return state;
      }
      return {
        ...state,
        player2: {
          ...state.player2,
          score: nextScore,
        },
      };
    });
  };

  const backlogButton1Scored = () => {
    const currentMode = mode();
    if (currentMode === GameMode.Setup) return;
    if (currentMode === GameMode.GameOver) {
      newGame();
      return;
    }
    if (currentMode === GameMode.MatchOver) {
      newMatch();
      return;
    }
    if (currentMode === GameMode.SwitchingSides || currentMode === GameMode.SwitchingSidesBeforeMatch) {
      clearSwitchSidesTimer();
      setMode(GameMode.Game);
      return;
    }
    if (!config.carryButtons && matchState.swapped) {
      player2Scored();
    } else {
      player1Scored();
    }
  };

  const backlogButton2Scored = () => {
    const currentMode = mode();
    if (currentMode === GameMode.Setup) return;
    if (currentMode === GameMode.GameOver) {
      newGame();
      return;
    }
    if (currentMode === GameMode.MatchOver) {
      newMatch();
      return;
    }
    if (currentMode === GameMode.SwitchingSides || currentMode === GameMode.SwitchingSidesBeforeMatch) {
      clearSwitchSidesTimer();
      setMode(GameMode.Game);
      return;
    }
    if (!config.carryButtons && matchState.swapped) {
      player1Scored();
    } else {
      player2Scored();
    }
  };

  const backlogButton1Correction = () => {
    const currentMode = mode();
    if (currentMode === GameMode.Setup) return;
    if (
      currentMode === GameMode.GameOver ||
      currentMode === GameMode.MatchOver ||
      currentMode === GameMode.SwitchingSides
    ) {
      undoLastWin();
      return;
    }
    if (!config.carryButtons && matchState.swapped) {
      player2Correction();
    } else {
      player1Correction();
    }
  };

  const backlogButton2Correction = () => {
    const currentMode = mode();
    if (currentMode === GameMode.Setup) return;
    if (
      currentMode === GameMode.GameOver ||
      currentMode === GameMode.MatchOver ||
      currentMode === GameMode.SwitchingSides
    ) {
      undoLastWin();
      return;
    }
    if (!config.carryButtons && matchState.swapped) {
      player1Correction();
    } else {
      player2Correction();
    }
  };

  const backlogRestart = () => {
    const currentMode = mode();
    if (currentMode === GameMode.Setup) return;
    if (currentMode === GameMode.MatchOver) {
      newMatch();
    } else {
      newGame();
    }
  };

  createEffect(() => {
    const url = config.backlogUrl;
    const pollIntervalMs = config.backlogPollIntervalMs ?? 500;
    const active = mode() !== GameMode.Setup;

    if (url && active) {
      if (backlogService) {
        backlogService.updateUrl(url);
        backlogService.updatePollInterval(pollIntervalMs);
      } else {
        backlogService = new BacklogService(
          url,
          setMatchState,
          setMode,
          backlogButton1Scored,
          backlogButton2Scored,
          backlogButton1Correction,
          backlogButton2Correction,
          backlogRestart,
          pollIntervalMs
        );
        backlogService.start();
        console.log("Started backlog service for:", url);
      }
    } else if (backlogService) {
      backlogService.stop();
      backlogService = null;
      console.log("Stopped backlog service");
    }
  });

  onCleanup(() => {
    clearSwitchSidesTimer();
    if (backlogService) {
      backlogService.stop();
      backlogService = null;
    }
  });

  return (
    <div
      classList={{
        "min-h-screen h-auto": true,
        "bg-gray-700": mode() === GameMode.Game,
        "bg-red-700": mode() === GameMode.Correction,
        "bg-green-700":
          mode() === GameMode.GameOver ||
          mode() === GameMode.MatchOver ||
          mode() === GameMode.SwitchingSides ||
          mode() === GameMode.SwitchingSidesBeforeMatch,
        "bg-yellow-500": mode() === GameMode.Setup,
      }}
      style={
        mode() === GameMode.Game
          ? { "background-color": config.bgColor }
          : undefined
      }
      id="main-content"
    >
      <div
        class="mx-auto max-w-5xl min-h-screen text-white xl:max-w-none"
        style={
          mode() === GameMode.Game
            ? { color: config.textColor }
            : undefined
        }
      >
        <Switch fallback={<div>Not Implemented</div>}>
          <Match
            when={mode() === GameMode.Game || mode() === GameMode.Correction}
          >
            <PlayingGame
              mode={mode()}
              setMode={setMode}
              setMatchState={setMatchState}
              config={config}
              matchState={matchState}
              onPlayer1Scored={player1Scored}
              onPlayer2Scored={player2Scored}
              onPlayer1Correction={player1Correction}
              onPlayer2Correction={player2Correction}
              onSwapSides={() => setMatchState((state) => ({ ...state, swapped: !state.swapped }))}
            />
          </Match>
          <Match when={mode() === GameMode.GameOver}>
            <GameOver matchState={matchState} config={config} newGame={newGame} onUndo={undoLastWin} />
          </Match>
          <Match when={mode() === GameMode.SwitchingSides}>
            <SwitchingSides setMode={setMode} isBeforeMatch={false} setMatchState={setMatchState} config={config} />
          </Match>
          <Match when={mode() === GameMode.SwitchingSidesBeforeMatch}>
            <SwitchingSides setMode={setMode} isBeforeMatch={true} setMatchState={setMatchState} config={config} />
          </Match>
          <Match when={mode() === GameMode.MatchOver}>
            <MatchOver newMatch={newMatch} matchState={matchState} config={config} onUndo={undoLastWin} />
          </Match>
          <Match when={mode() === GameMode.Setup}>
            <Setup
              config={config}
              setConfig={setConfig}
              setMode={setMode}
              matchState={matchState}
              setMatchState={setMatchState}
            />
          </Match>
        </Switch>
      </div>

      <Show when={mode() !== GameMode.Setup}>
        <Show when={!soundUnlocked()}>
          <button
            type="button"
            id="sound-status-button"
            data-testid="sound-status-button"
            onClick={() => soundService.unlock()}
            title={t(config.language, "soundLocked")}
            class="fixed left-0 bottom-0 ml-4 mb-4 px-3 py-2 flex items-center gap-2 font-mono text-xs md:text-sm font-bold uppercase bg-amber-300 text-black border border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 cursor-pointer selectable"
          >
            <span aria-hidden="true">🔇</span>
            <span>{t(config.language, "soundLocked")}</span>
          </button>
        </Show>
        <Menu>
          <ul class="min-w-24 text-center mb-2 bg-white border border-b-4 border-r-4 box-shadow border-black font-mono font-bold divide-y-2 divide-y-black">
            <Show when={mode() === GameMode.Game}>
              <li class="p-2">
                <button
                  class="cursor-pointer whitespace-nowrap"
                  data-testid="correction-button"
                  title={t(config.language, "correction")}
                  onClick={() => setMode(GameMode.Correction)}
                >
                  {t(config.language, "correction")}
                </button>
              </li>
            </Show>
            <Show when={mode() === GameMode.Correction}>
              <li class="p-2">
                <button
                  class="cursor-pointer whitespace-nowrap"
                  onClick={() => setMode(GameMode.Game)}
                  title={t(config.language, "correctionComplete")}
                  data-testid="end-correction-button"
                >
                  {t(config.language, "correctionComplete")}
                </button>
              </li>
            </Show>
            <li class="p-2">
              <button
                class="cursor-pointer whitespace-nowrap"
                onClick={resetMatch}
                title={t(config.language, "newMatch")}
                data-testid="menu-new-match-button"
              >
                {t(config.language, "newMatch")}
              </button>
            </li>
            <li class="p-2">
              <a href={`${import.meta.env.BASE_URL.replace(/\/?$/, "/")}help`} target="_blank" data-testid="help-button">
                {t(config.language, "help")}
              </a>
            </li>
            <li class="p-2">
              <button
                class="cursor-pointer"
                onClick={() => setMode(GameMode.Setup)}
                title={t(config.language, "setup")}
                data-testid="setup-button"
              >
                {t(config.language, "setup")}
              </button>
            </li>
            <li class="p-2">
              <button
                class="cursor-pointer whitespace-nowrap"
                onClick={() => {
                  if (document.fullscreenElement) {
                    document.exitFullscreen();
                  } else {
                    document.documentElement.requestFullscreen();
                  }
                }}
                title={t(config.language, "fullscreen")}
                data-testid="fullscreen-button"
              >
                {t(config.language, "fullscreen")}
              </button>
            </li>
            <li class="p-2 flex items-center justify-center gap-2">
              <button
                class="cursor-pointer px-1.5 py-0.5 rounded"
                classList={{
                  "bg-black text-white": config.language === "en",
                  "text-gray-600": config.language !== "en",
                }}
                onClick={() => setLanguage("en")}
                data-testid="lang-en-button"
              >
                EN
              </button>
              <button
                class="cursor-pointer px-1.5 py-0.5 rounded"
                classList={{
                  "bg-black text-white": config.language === "lt",
                  "text-gray-600": config.language !== "lt",
                }}
                onClick={() => setLanguage("lt")}
                data-testid="lang-lt-button"
              >
                LT
              </button>
            </li>
          </ul>
        </Menu>
      </Show>
    </div>
  );
}

// swap sides button in menu
//<button
//  class="py-2 px-4 font-mono font-bold text-black uppercase bg-white border border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 border-t border-l selectable"
//  onClick={() =>
//    setMatchState((state) => ({ ...state, swapped: !state.swapped }))
//  }
//  title="Correct a scoring mistake"
//  data-testid="end-correction-button"
//>
//  swap
//</button>
/*
 *
      {mode() !== GameMode.Setup && (
        <>
          <div
            id="help"
            class="fixed bottom-0 right-1/2 mb-4 transform translate-x-1/2"
          >
            <a
              class="block py-2 px-4 font-mono font-bold text-black uppercase bg-white border border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 border-t border-l selectable"
              href="/help"
              target="_blank"
              data-testid="help-button"
            >
              Help
            </a>
          </div>
          <div id="config" class="fixed right-0 bottom-0 mr-4 mb-4">
            <button
              class="py-2 px-4 font-mono font-bold text-black uppercase bg-white border border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 border-t border-l-1 selectable"
              onClick={() => setMode(GameMode.Setup)}
              title="Configure Match Settings"
              data-testid="setup-button"
            >
              Setup
            </button>
          </div>
        </>
      )}
*/
