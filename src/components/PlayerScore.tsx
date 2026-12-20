import { GameMode } from "./common";
import { createSignal, createEffect } from "solid-js";
import { t, type Language } from "./i18n";

interface PlayerScoreProps {
  mode: GameMode;
  lang: Language;
  showBorder: boolean;
  showGames: boolean;
  showScoreButtons: boolean;
  showScoreTitles: boolean;
  name: string;
  reverse: boolean;
  score: number;
  games: number;
  onScore: Function;
  onCorrection: Function;
  testid: string;
  redNumber: boolean;
  isServing: boolean;
  showServerControl: boolean;
  matchHasNotStarted: boolean;
  onChooseInitialServer?: Function;
  isChosenAsInitialServer: boolean;
  onSwapSides?: Function;
  buttonLabel: string;
  borderColor?: string;
  serveColor?: string;
}

export default function PlayerScore(props: PlayerScoreProps) {
  const [isAnimating, setIsAnimating] = createSignal(false);
  const [previousScore, setPreviousScore] = createSignal(props.score);
  const [scoreChange, setScoreChange] = createSignal<'increase' | 'decrease' | 'none'>('none');
  const [buttonPressed, setButtonPressed] = createSignal(false);
  const [gamesAnimating, setGamesAnimating] = createSignal(false);
  const [previousGames, setPreviousGames] = createSignal(props.games);

  // Watch for score changes to trigger animations
  createEffect(() => {
    const currentScore = props.score;
    const prevScore = previousScore();
    
    if (currentScore !== prevScore) {
      setIsAnimating(true);
      
      // Determine the type of score change
      if (currentScore > prevScore) {
        setScoreChange('increase');
      } else if (currentScore < prevScore) {
        setScoreChange('decrease');
      }
      
      setPreviousScore(currentScore);
      
      // Reset animation after duration
      setTimeout(() => {
        setIsAnimating(false);
        setScoreChange('none');
      }, 400);
    }
  });

  // Watch for games changes to trigger animations
  createEffect(() => {
    const currentGames = props.games;
    if (currentGames !== previousGames()) {
      setGamesAnimating(true);
      setPreviousGames(currentGames);
      setTimeout(() => setGamesAnimating(false), 600);
    }
  });

  const handleScoreClick = () => {
    setButtonPressed(true);
    props.onScore();
    setTimeout(() => setButtonPressed(false), 200);
  };

  const handleCorrectionClick = () => {
    setButtonPressed(true);
    props.onCorrection();
    setTimeout(() => setButtonPressed(false), 200);
  };

  const handleScoreNumberClick = () => {
    if (props.mode === GameMode.Game) {
      handleScoreClick();
    } else if (props.mode === GameMode.Correction) {
      handleCorrectionClick();
    }
  };

  const borderStyle = () =>
    props.mode === GameMode.Game && props.borderColor
      ? { "border-color": props.borderColor }
      : undefined;

  const nameStyle = () => {
    const s: Record<string, string> = {};
    if (props.mode === GameMode.Game && props.borderColor) {
      s["border-color"] = props.borderColor;
    }
    if (props.isServing && props.serveColor) {
      s.color = props.serveColor;
    }
    return Object.keys(s).length > 0 ? s : undefined;
  };

  return (
    <div
      classList={{
        "player-score-col ltr flex flex-col font-sports tracking-wider mt-20 pb-8": true,
        "player-score-no-titles": !props.showScoreTitles,
        "player-score-no-games": !props.showGames,
        "player-score-with-buttons": props.showScoreButtons,
        "border-r-2 border-black": props.showBorder,
      }}
      style={props.showBorder ? borderStyle() : undefined}
    >
      <div classList={{ "player-score-header-row flex mx-4": true, "flex-row-reverse": props.reverse }}>
        <div
          class="player-score-pane player-score-name-wrap mb-8 text-3xl font-medium tracking-wider text-center md:text-5xl xl:text-7xl"
          classList={{
            "w-3/5": props.showGames,
            "w-full": !props.showGames,
          }}
        >
          <span
            class="player-score-name px-8 pb-2 w-auto border-b-4 border-black relative transition-colors duration-200"
            classList={{
              "text-yellow-400": props.isServing && !props.serveColor,
            }}
            style={nameStyle()}
            data-testid={`${props.testid}-name`}
            data-serving={props.isServing ? "true" : "false"}
          >
            {props.name}
          </span>
        </div>
        {props.showGames && <div class="player-games-pane w-2/5" aria-hidden="true" />}
      </div>
      <div classList={{ "player-score-row flex mx-4": true, "flex-row-reverse": props.reverse }}>
        <div
          class="player-score-pane flex-col items-center font-medium text-center"
          classList={{
            "w-3/5": props.showGames,
            "w-full": !props.showGames,
          }}
        >
          {props.showScoreTitles && (
            <div
              class="player-score-title text-2xl md:text-5xl transition-colors duration-200"
              data-testid={`${props.testid}-score-title`}
            >
              {t(props.lang, "score")}
            </div>
          )}
          <div
            class="player-score-number leading-none font-seven transition-all duration-200 ease-out cursor-pointer select-none"
            classList={{
              "text-[15rem] md:text-[28rem]": props.score < 100,
              "player-score-number-wide2digit": props.score >= 20 && props.score < 100,
              "player-score-number-3digit text-[9rem] md:text-[18rem]": props.score >= 100,
            }}
            onClick={handleScoreNumberClick}
            data-testid={`${props.testid}-score`}
          >
            <span
              class="inline-block transition-all duration-300 ease-out"
              classList={{
                "score-bounce": isAnimating(),
                "text-rose-400 score-glow-correction": props.redNumber,
                "text-green-400 score-glow-increase": !props.redNumber && isAnimating() && scoreChange() === 'increase',
                "text-yellow-400 score-glow-decrease": !props.redNumber && isAnimating() && scoreChange() === 'decrease',
              }}
            >
              {props.score}
            </span>

          </div>
          {!props.showGames && props.mode === GameMode.Game && props.matchHasNotStarted && (
            <div class="flex justify-center items-center mt-2 gap-2">
              {props.showServerControl && (
                <button
                  class="py-1 px-2 text-black uppercase text-xs border-r-2 border-b-2 active:border-r-0 active:border-b-0 active:border-t-2 active:border-l-2 font-sports border-t border-l selectable transition-transform duration-150 ease-out"
                  classList={{
                    "scale-95": buttonPressed(),
                    "scale-100": !buttonPressed(),
                    "bg-green-400 border-green-600": props.isChosenAsInitialServer,
                    "bg-gray-300 border-gray-500": !props.isChosenAsInitialServer,
                  }}
                  onClick={() => props.onChooseInitialServer?.()}
                  data-testid={`${props.testid}-serve-button`}
                >
                  {props.isChosenAsInitialServer
                    ? t(props.lang, "willServe", { name: props.name })
                    : t(props.lang, "serves", { name: props.name })}
                </button>
              )}
              <button
                class="py-1 px-2 text-black uppercase text-xs border-r-2 border-b-2 active:border-r-0 active:border-b-0 active:border-t-2 active:border-l-2 font-sports border-t border-l selectable transition-transform duration-150 ease-out bg-blue-300 border-blue-500"
                onClick={() => props.onSwapSides?.()}
                data-testid="swap-sides-button"
              >
                {t(props.lang, "swapSides")} ({props.buttonLabel})
              </button>
            </div>
          )}
        </div>
        {props.showGames && (
          <div class="player-games-pane flex-col items-center w-2/5 text-center">
            {props.showScoreTitles && (
              <div class="player-games-title text-xl font-medium tracking-wider md:text-3xl">
                {t(props.lang, "games")}
              </div>
            )}
            <div
              class="player-games-number text-[9.6rem] leading-none md:text-[19.2rem] font-seven"
              data-testid={`${props.testid}-games`}
            >
              <span
                class="inline-block transition-all duration-300 ease-out"
                classList={{
                  "scale-125 text-green-400 games-glow": gamesAnimating(),
                  "scale-100": !gamesAnimating(),
                }}
              >
                {props.games}
              </span>
            </div>

            {props.mode === GameMode.Game && props.matchHasNotStarted && (
              <div class="flex flex-col items-center mt-2 gap-2">
                {props.showServerControl && (
                  <button
                    class="py-1 px-2 text-black uppercase text-xs border-r-2 border-b-2 active:border-r-0 active:border-b-0 active:border-t-2 active:border-l-2 font-sports border-t border-l selectable transition-transform duration-150 ease-out"
                    classList={{
                      "scale-95": buttonPressed(),
                      "scale-100": !buttonPressed(),
                      "bg-green-400 border-green-600": props.isChosenAsInitialServer,
                      "bg-gray-300 border-gray-500": !props.isChosenAsInitialServer,
                    }}
                    onClick={() => props.onChooseInitialServer?.()}
                    data-testid={`${props.testid}-serve-button`}
                  >
                    {props.isChosenAsInitialServer
                      ? t(props.lang, "willServe", { name: props.name })
                      : t(props.lang, "serves", { name: props.name })}
                  </button>
                )}
                <button
                  class="py-1 px-2 text-black uppercase text-xs border-r-2 border-b-2 active:border-r-0 active:border-b-0 active:border-t-2 active:border-l-2 font-sports border-t border-l selectable transition-transform duration-150 ease-out bg-blue-300 border-blue-500"
                  onClick={() => props.onSwapSides?.()}
                  data-testid="swap-sides-button"
                >
                  {t(props.lang, "swapSides")} ({props.buttonLabel})
                </button>
              </div>
            )}

          </div>
        )}
      </div>
      {props.showScoreButtons && props.mode === GameMode.Game && (
        <div class="player-score-action flex col-span-full col-start-1 justify-center mt-8 text-lg font-medium tracking-wider md:text-2xl">
          <button
            class="py-2 px-4 mx-4 text-black uppercase bg-white border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 font-sports border-t border-l selectable transition-transform duration-150 ease-out"
            classList={{
              "scale-95": buttonPressed(),
              "scale-100": !buttonPressed(),
            }}
            onClick={handleScoreClick}
            data-testid={`${props.testid}-button`}
          >
            {t(props.lang, "scored", { name: props.name })}
          </button>
        </div>
      )}
      {props.showScoreButtons && props.mode === GameMode.Correction && (
        <div class="player-score-action flex col-span-full col-start-1 justify-center mt-8 text-2xl font-medium tracking-wider">
          <button
            class="py-2 px-4 mx-4 text-black uppercase bg-white border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 border-t border-l font-sports selectable transition-transform duration-150 ease-out"
            classList={{
              "scale-95": buttonPressed(),
              "scale-100": !buttonPressed(),
            }}
            data-testid={`${props.testid}-correction-button`}
            onClick={handleCorrectionClick}
          >
            {t(props.lang, "subtractPoint", { name: props.name })}
          </button>
        </div>
      )}
    </div>
  );
}
