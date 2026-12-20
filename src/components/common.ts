import { defaultLanguage, type Language } from "./i18n";

export enum GameMode {
  GameOver = 0,
  MatchOver = 1,
  Game = 2,
  Correction = 3,
  Setup = 4,
  SwitchingSides = 5,
  SwitchingSidesBeforeMatch = 6,
}

// TODO: add config for showing swap ends reminder
// TODO: add config for auto-starting the next game

export type ServerMode = "alternate2" | "lastScorer" | "none";

export type SportPresetId =
  | "tableTennis"
  | "volleyball"
  | "badminton"
  | "pickleball"
  | "squash"
  | "freeCount";

export type SportPreset = {
  winningScore: number;
  winByTwo: boolean;
  matchLength: number;
  serverMode: ServerMode;
  switchSides: boolean;
};

export const SPORT_PRESETS: Record<SportPresetId, SportPreset> = {
  tableTennis: {
    winningScore: 11,
    winByTwo: true,
    matchLength: 5,
    serverMode: "alternate2",
    switchSides: true,
  },
  volleyball: {
    winningScore: 25,
    winByTwo: true,
    matchLength: 5,
    serverMode: "lastScorer",
    switchSides: true,
  },
  badminton: {
    winningScore: 21,
    winByTwo: true,
    matchLength: 3,
    serverMode: "lastScorer",
    switchSides: true,
  },
  pickleball: {
    winningScore: 11,
    winByTwo: true,
    matchLength: 3,
    serverMode: "lastScorer",
    switchSides: true,
  },
  squash: {
    winningScore: 11,
    winByTwo: true,
    matchLength: 5,
    serverMode: "lastScorer",
    switchSides: false,
  },
  freeCount: {
    winningScore: 0,
    winByTwo: false,
    matchLength: 1,
    serverMode: "none",
    switchSides: false,
  },
};

export type GameConfig = {
  matchLength: number;
  player1Key: string;
  player2Key: string;
  scoreCorrectionKey: string;
  winningScore: number;
  winByTwo: boolean;
  serverMode: ServerMode;
  switchSides: boolean;
  carryButtons: boolean;
  player1CorrectionKey: string;
  player2CorrectionKey: string;
  autoRestart: boolean;
  showScoreButtons: boolean;
  showScoreTitles: boolean;
  backlogUrl?: string;
  backlogPollIntervalMs: number;
  language: Language;
  bgColor: string;
  textColor: string;
  borderColor: string;
  serveColor: string;
};

export type Player = {
  name: string;
  score: number;
  games: number;
};

export type GameResult = {
  winner: Player;
  player1Score: number;
  player2Score: number;
};

export type MatchState = {
  player1: Player;
  player2: Player;
  gameLog: GameResult[];
  swapped: boolean;
  initialServer?: 'player1' | 'player2';
  lastScorer?: 'player1' | 'player2';
};

export enum BacklogEventType {
  Player1Scored = 1,
  Player2Scored = 2, 
  Player1Decrease = 3,
  Player2Decrease = 4,
  RestartGame = 5,
}

export type BacklogEvent = {
  type: BacklogEventType;
  timestamp: string;
};

const isTasmotaBuild = import.meta.env?.PUBLIC_TASMOTA_BUILD === "1";
const basePath = (import.meta.env?.BASE_URL ?? "/").replace(/\/?$/, "/");
const predefinedBacklogUrl =
  import.meta.env?.PUBLIC_BACKLOG_URL ||
  (isTasmotaBuild ? `${basePath}events` : undefined);

export const BACKLOG_POLL_INTERVAL_OPTIONS = [500, 1000, 1500] as const;

export const defaultGameConfig: GameConfig = {
  matchLength: 5,
  winningScore: 11,
  winByTwo: true,
  serverMode: "alternate2",
  switchSides: true,
  carryButtons: false,
  autoRestart: true,
  showScoreButtons: false,
  showScoreTitles: true,
  player1Key: "ArrowLeft",
  player2Key: "ArrowRight",
  scoreCorrectionKey: "Tab",
  player1CorrectionKey: "1",
  player2CorrectionKey: "2",
  backlogUrl: predefinedBacklogUrl,
  backlogPollIntervalMs: 500,
  language: defaultLanguage,
  bgColor: "#374151",
  textColor: "#ffffff",
  borderColor: "#000000",
  serveColor: "#facc15",
};
