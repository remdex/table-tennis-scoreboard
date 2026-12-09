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
      setTimeout(() => {
        setMode(GameMode.Game);
      }, 3000);
    } else {
      setMode(GameMode.Game);
    }
  };
  const newMatch = () => {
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
      id="main-content"
    >
      <div class="mx-auto max-w-5xl min-h-screen text-white xl:max-w-none">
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
              newGame={newGame}
              onSwapSides={() => setMatchState((state) => ({ ...state, swapped: !state.swapped }))}
            />
          </Match>
          <Match when={mode() === GameMode.GameOver}>
            <GameOver matchState={matchState} config={config} newGame={newGame} />
          </Match>
          <Match when={mode() === GameMode.SwitchingSides}>
            <SwitchingSides setMode={setMode} isBeforeMatch={false} setMatchState={setMatchState} config={config} />
          </Match>
          <Match when={mode() === GameMode.SwitchingSidesBeforeMatch}>
            <SwitchingSides setMode={setMode} isBeforeMatch={true} setMatchState={setMatchState} config={config} />
          </Match>
          <Match when={mode() === GameMode.MatchOver}>
            <MatchOver newMatch={newMatch} matchState={matchState} config={config} />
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
