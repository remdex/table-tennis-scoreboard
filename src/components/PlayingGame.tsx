import {
  createSignal,
  onCleanup,
  onMount,
  type Accessor,
  type Setter,
} from "solid-js";
import { GameMode, type GameConfig, type MatchState } from "./common";
import PlayerScore from "./PlayerScore";

// TODO: option to hide ui
interface PlayingGameProps {
  mode: GameMode;
  setMode: Setter<GameMode>;
  config: GameConfig;
  matchState: MatchState;
  setMatchState: Setter<MatchState>;
  onPlayer1Scored: () => void;
  onPlayer2Scored: () => void;
  onPlayer1Correction: () => void;
  onPlayer2Correction: () => void;
  onSwapSides: () => void;
}

interface SidePlayer {
  name: string;
  score: number;
  games: number;
  onScore: Function;
  onCorrection: Function;
  redNumber: Accessor<boolean>;
  isServing: boolean;
  onChooseInitialServer?: Function;
  isChosenAsInitialServer: boolean;
  buttonLabel: string;
}

export default function PlayingGame(props: PlayingGameProps) {
  const [player1RedNumber, setPlayer1RedNumber] = createSignal(false);
  const [player2RedNumber, setPlayer2RedNumber] = createSignal(false);

  // Calculate who should serve based on configured serverMode
  const calculateCurrentServer = (): 'player1' | 'player2' | undefined => {
    const serverMode = props.config.serverMode ?? "alternate2";
    if (serverMode === "none") {
      return undefined;
    }

    const p1 = props.matchState.player1.score;
    const p2 = props.matchState.player2.score;
    const totalPoints = p1 + p2;
    const totalGames = props.matchState.player1.games + props.matchState.player2.games;
    const winningScore = props.config.winningScore;
    const initialServer = props.matchState.initialServer || 'player1';
    let gameStartServer: 'player1' | 'player2';
    if (totalGames % 2 === 0) {
      gameStartServer = initialServer;
    } else {
      gameStartServer = initialServer === 'player1' ? 'player2' : 'player1';
    }

    if (serverMode === "lastScorer") {
      return props.matchState.lastScorer ?? gameStartServer;
    }

    // Table tennis mode: alternate every 2 points, or every 1 point at deuce
    if (winningScore > 0 && p1 >= winningScore - 1 && p2 >= winningScore - 1) {
      // Deuce: alternate every point
      if (totalPoints % 2 === 0) {
        return gameStartServer;
      } else {
        return gameStartServer === 'player1' ? 'player2' : 'player1';
      }
    } else {
      // Normal: alternate every 2 points
      const servePairs = Math.floor(totalPoints / 2);
      if (servePairs % 2 === 0) {
        return gameStartServer;
      } else {
        return gameStartServer === 'player1' ? 'player2' : 'player1';
      }
    }
  };

  // Check if match has not started (no scores and no games played)
  const matchHasNotStarted = () => {
    return props.matchState.player1.score === 0 && 
           props.matchState.player2.score === 0 && 
           props.matchState.player1.games === 0 && 
           props.matchState.player2.games === 0;
  };

  // Handle choosing initial server
  const choosePlayer1AsInitialServer = () => {
    props.setMatchState((state) => ({
      ...state,
      initialServer: 'player1'
    }));
    // Save to localStorage for future matches
    if (globalThis.localStorage) {
      localStorage.setItem("initialServer", "player1");
    }
  };

  const choosePlayer2AsInitialServer = () => {
    props.setMatchState((state) => ({
      ...state,
      initialServer: 'player2'
    }));
    // Save to localStorage for future matches
    if (globalThis.localStorage) {
      localStorage.setItem("initialServer", "player2");
    }
  };

  const player1Scored = () => props.onPlayer1Scored();
  const player2Scored = () => props.onPlayer2Scored();
  const player1Correction = () => props.onPlayer1Correction();
  const player2Correction = () => props.onPlayer2Correction();
  const leftPlayer = (): SidePlayer => {
    const currentServer = calculateCurrentServer();
    const buttonLabel =
      props.config.carryButtons && props.matchState.swapped ? "P2" : "P1";
    return props.matchState.swapped
      ? {
          ...props.matchState.player2,
          onScore: player2Scored,
          onCorrection: player2Correction,
          redNumber: player2RedNumber,
          isServing: currentServer === 'player2',
          onChooseInitialServer: choosePlayer2AsInitialServer,
          isChosenAsInitialServer: props.matchState.initialServer === 'player2',
          buttonLabel,
        }
      : {
          ...props.matchState.player1,
          onScore: player1Scored,
          onCorrection: player1Correction,
          redNumber: player1RedNumber,
          isServing: currentServer === 'player1',
          onChooseInitialServer: choosePlayer1AsInitialServer,
          isChosenAsInitialServer: props.matchState.initialServer === 'player1',
          buttonLabel,
        };
  };

  const rightPlayer = (): SidePlayer => {
    const currentServer = calculateCurrentServer();
    const buttonLabel =
      props.config.carryButtons && props.matchState.swapped ? "P1" : "P2";
    return props.matchState.swapped
      ? {
          ...props.matchState.player1,
          onScore: player1Scored,
          onCorrection: player1Correction,
          redNumber: player1RedNumber,
          isServing: currentServer === 'player1',
          onChooseInitialServer: choosePlayer1AsInitialServer,
          isChosenAsInitialServer: props.matchState.initialServer === 'player1',
          buttonLabel,
        }
      : {
          ...props.matchState.player2,
          onScore: player2Scored,
          onCorrection: player2Correction,
          redNumber: player2RedNumber,
          isServing: currentServer === 'player2',
          onChooseInitialServer: choosePlayer2AsInitialServer,
          isChosenAsInitialServer: props.matchState.initialServer === 'player2',
          buttonLabel,
        };
  };

  const handleKeyUp = (ev: KeyboardEvent) => {
    console.log("keyboard event");
    if (props.mode === GameMode.Game) {
      ev.preventDefault();
      if (ev.key === props.config.player1Key) {
        player1Scored();
      } else if (ev.key === props.config.player2Key) {
        player2Scored();
      } else if (ev.key === props.config.scoreCorrectionKey) {
        props.setMode(GameMode.Correction);
      } else if (ev.key === props.config.player1CorrectionKey) {
        setPlayer1RedNumber(true);
        player1Correction();
        setTimeout(() => setPlayer1RedNumber(false), 300);
      } else if (ev.key === props.config.player2CorrectionKey) {
        setPlayer2RedNumber(true);
        player2Correction();
        setTimeout(() => setPlayer2RedNumber(false), 300);
      }
    } else if (props.mode === GameMode.Correction) {
      ev.preventDefault();
      if (
        ev.key === props.config.player1Key ||
        ev.key === props.config.player1CorrectionKey
      ) {
        player1Correction();
      } else if (
        ev.key === props.config.player2Key ||
        ev.key === props.config.player2CorrectionKey
      ) {
        player2Correction();
      } else if (ev.key === props.config.scoreCorrectionKey) {
        props.setMode(GameMode.Game);
      }
    }
  };
  onMount(() => {
    if (globalThis.addEventListener) {
      console.log("added event listener");
      globalThis.addEventListener("keyup", handleKeyUp);
    }
  });

  onCleanup(() => {
    if (globalThis.removeEventListener) {
      globalThis.removeEventListener("keyup", handleKeyUp);
    }
  });

  const showGames = () => props.config.matchLength > 1;

  return (
    <main class="grid grid-cols-2 overflow-x-clip">
      <PlayerScore
        mode={props.mode}
        lang={props.config.language}
        showBorder={true}
        showGames={showGames()}
        showScoreButtons={props.config.showScoreButtons}
        showScoreTitles={props.config.showScoreTitles ?? true}
        name={leftPlayer().name}
        reverse={false}
        score={leftPlayer().score}
        games={leftPlayer().games}
        onScore={leftPlayer().onScore}
        onCorrection={leftPlayer().onCorrection}
        redNumber={leftPlayer().redNumber()}
        isServing={leftPlayer().isServing}
        showServerControl={(props.config.serverMode ?? "alternate2") !== "none"}
        matchHasNotStarted={matchHasNotStarted()}
        onChooseInitialServer={leftPlayer().onChooseInitialServer}
        isChosenAsInitialServer={leftPlayer().isChosenAsInitialServer}
        onSwapSides={props.onSwapSides}
        buttonLabel={leftPlayer().buttonLabel}
        borderColor={props.config.borderColor}
        serveColor={props.config.serveColor}
        testid="left"
      />
      <PlayerScore
        mode={props.mode}
        lang={props.config.language}
        showBorder={false}
        showGames={showGames()}
        showScoreButtons={props.config.showScoreButtons}
        showScoreTitles={props.config.showScoreTitles ?? true}
        name={rightPlayer().name}
        reverse={true}
        score={rightPlayer().score}
        games={rightPlayer().games}
        onScore={rightPlayer().onScore}
        onCorrection={rightPlayer().onCorrection}
        redNumber={rightPlayer().redNumber()}
        isServing={rightPlayer().isServing}
        showServerControl={(props.config.serverMode ?? "alternate2") !== "none"}
        matchHasNotStarted={matchHasNotStarted()}
        onChooseInitialServer={rightPlayer().onChooseInitialServer}
        isChosenAsInitialServer={rightPlayer().isChosenAsInitialServer}
        onSwapSides={props.onSwapSides}
        buttonLabel={rightPlayer().buttonLabel}
        borderColor={props.config.borderColor}
        serveColor={props.config.serveColor}
        testid="right"
      />
    </main>
  );
}
