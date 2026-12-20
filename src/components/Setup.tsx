import { createSignal, createEffect, type Setter } from "solid-js";
import {
  GameMode,
  SPORT_PRESETS,
  defaultGameConfig,
  type GameConfig,
  type MatchState,
  type ServerMode,
  type SportPresetId,
} from "./common";
import { normalizeLanguage, t, type Language } from "./i18n";

interface SetupProps {
  config: GameConfig;
  setConfig: Setter<GameConfig>;
  setMode: Setter<GameMode>;
  matchState: MatchState;
  setMatchState: Setter<MatchState>;
}

enum Listening {
  None = 0,
  Player1Key = 1,
  Player2Key = 2,
  ScoreCorrectionKey = 3,
  Player1CorrectionKey = 4,
  Player2CorrectionKey = 5,
}

export default function Setup(props: SetupProps) {
  let formRef!: HTMLFormElement;

  const [listeningFor, setListeningFor] = createSignal<Listening>(
    Listening.None,
  );
  const [player1Key, setPlayer1Key] = createSignal(props.config.player1Key);
  const [player2Key, setPlayer2Key] = createSignal(props.config.player2Key);
  const [player1CorrectionKey, setPlayer1CorrectionKey] = createSignal(
    props.config.player1CorrectionKey,
  );
  const [player2CorrectionKey, setPlayer2CorrectionKey] = createSignal(
    props.config.player2CorrectionKey,
  );
  const [scoreCorrectionKey, setScoreCorrectionKey] = createSignal(
    props.config.scoreCorrectionKey,
  );
  const [selectedLang, setSelectedLang] = createSignal<Language>(
    props.config.language,
  );
  const [winningScoreVal, setWinningScoreVal] = createSignal(
    props.config.winningScore,
  );
  const [matchLengthVal, setMatchLengthVal] = createSignal(
    props.config.matchLength,
  );
  const [winByTwoVal, setWinByTwoVal] = createSignal(
    props.config.winByTwo ?? true,
  );
  const [serverModeVal, setServerModeVal] = createSignal<ServerMode>(
    props.config.serverMode ?? "alternate2",
  );
  const [switchSidesVal, setSwitchSidesVal] = createSignal(
    props.config.switchSides,
  );
  const [bgColorVal, setBgColorVal] = createSignal(
    props.config.bgColor || defaultGameConfig.bgColor,
  );
  const [textColorVal, setTextColorVal] = createSignal(
    props.config.textColor || defaultGameConfig.textColor,
  );
  const [borderColorVal, setBorderColorVal] = createSignal(
    props.config.borderColor || defaultGameConfig.borderColor,
  );
  const [serveColorVal, setServeColorVal] = createSignal(
    props.config.serveColor || defaultGameConfig.serveColor,
  );

  const resetColors = () => {
    setBgColorVal(defaultGameConfig.bgColor);
    setTextColorVal(defaultGameConfig.textColor);
    setBorderColorVal(defaultGameConfig.borderColor);
    setServeColorVal(defaultGameConfig.serveColor);
  };

  const applyPreset = (presetId: SportPresetId) => {
    const preset = SPORT_PRESETS[presetId];
    setWinningScoreVal(preset.winningScore);
    setMatchLengthVal(preset.matchLength);
    setWinByTwoVal(preset.winByTwo);
    setServerModeVal(preset.serverMode);
    setSwitchSidesVal(preset.switchSides);
  };

  const isPresetActive = (presetId: SportPresetId) => {
    const p = SPORT_PRESETS[presetId];
    return (
      winningScoreVal() === p.winningScore &&
      matchLengthVal() === p.matchLength &&
      winByTwoVal() === p.winByTwo &&
      serverModeVal() === p.serverMode &&
      switchSidesVal() === p.switchSides
    );
  };

  const recordPlayer1Key = (ev: KeyboardEvent) => {
    ev.preventDefault();
    if (ev.key !== "Escape") {
      setPlayer1Key(ev.key);
    }
    document.removeEventListener("keyup", recordPlayer1Key);
    setListeningFor(Listening.None);
  };

  const listenForPlayer1Key = () => {
    document.addEventListener("keyup", recordPlayer1Key);
    setListeningFor(Listening.Player1Key);
  };

  const recordPlayer2Key = (ev: KeyboardEvent) => {
    ev.preventDefault();
    if (ev.key !== "Escape") {
      setPlayer2Key(ev.key);
    }
    document.removeEventListener("keyup", recordPlayer2Key);
    setListeningFor(Listening.None);
  };

  const listenForPlayer2Key = () => {
    document.addEventListener("keyup", recordPlayer2Key);
    setListeningFor(Listening.Player2Key);
  };

  const recordScoreCorrectionKey = (ev: KeyboardEvent) => {
    ev.preventDefault();
    if (ev.key !== "Escape") {
      setScoreCorrectionKey(ev.key);
    }
    document.removeEventListener("keyup", recordScoreCorrectionKey);
    setListeningFor(Listening.None);
  };

  const listenForScoreCorrectionKey = () => {
    document.addEventListener("keyup", recordScoreCorrectionKey);
    setListeningFor(Listening.ScoreCorrectionKey);
  };

  const recordPlayer1CorrectionKey = (ev: KeyboardEvent) => {
    ev.preventDefault();
    if (ev.key !== "Escape") {
      setPlayer1CorrectionKey(ev.key);
    }
    document.removeEventListener("keyup", recordPlayer1CorrectionKey);
    setListeningFor(Listening.None);
  };

  const listenForPlayer1CorrectionKey = () => {
    document.addEventListener("keyup", recordPlayer1CorrectionKey);
    setListeningFor(Listening.Player1CorrectionKey);
  };

  const recordPlayer2CorrectionKey = (ev: KeyboardEvent) => {
    ev.preventDefault();
    if (ev.key !== "Escape") {
      setPlayer2CorrectionKey(ev.key);
    }
    document.removeEventListener("keyup", recordPlayer2CorrectionKey);
    setListeningFor(Listening.None);
  };

  const listenForPlayer2CorrectionKey = () => {
    document.addEventListener("keyup", recordPlayer2CorrectionKey);
    setListeningFor(Listening.Player2CorrectionKey);
  };

  const saveConfig = (ev: SubmitEvent) => {
    ev.preventDefault();
    const data = new FormData(formRef);

    let matchLength = parseInt(data.get("matchLength") as string, 10);
    if (isNaN(matchLength)) {
      matchLength = props.config.matchLength;
    } else if (matchLength % 2 == 0) {
      matchLength += 1;
    }

    let winningScore = parseInt(data.get("winningScore") as string, 10);
    if (isNaN(winningScore) || winningScore < 0) {
      winningScore = props.config.winningScore;
    }

    const player1Name =
      data.get("player1Name") ?? props.matchState.player1.name;
    const player2Name =
      data.get("player2Name") ?? props.matchState.player2.name;

    const winByTwo = data.get("winByTwo") === "on" || false;
    const rawServerMode = (data.get("serverMode") as string) || serverModeVal();
    const serverMode: ServerMode =
      rawServerMode === "lastScorer" || rawServerMode === "none"
        ? rawServerMode
        : "alternate2";
    const switchSides = data.get("switchSides") === "on" || false;
    const carryButtons = data.get("carryButtons") === "on" || false;
    const autoRestart = data.get("autoRestart") === "on" || false;
    const showScoreButtons = data.get("showScoreButtons") === "on" || false;
    const showScoreTitles = data.get("showScoreTitles") === "on" || false;
    const backlogUrl = data.get("backlogUrl") as string || undefined;
    const parsedPollInterval = parseInt(data.get("backlogPollIntervalMs") as string, 10);
    const backlogPollIntervalMs =
      parsedPollInterval === 500 || parsedPollInterval === 1000 || parsedPollInterval === 1500
        ? parsedPollInterval
        : 500;
    const language = normalizeLanguage((data.get("language") as string) || selectedLang());
    const bgColor = (data.get("bgColor") as string) || bgColorVal() || defaultGameConfig.bgColor;
    const textColor = (data.get("textColor") as string) || textColorVal() || defaultGameConfig.textColor;
    const borderColor = (data.get("borderColor") as string) || borderColorVal() || defaultGameConfig.borderColor;
    const serveColor = (data.get("serveColor") as string) || serveColorVal() || defaultGameConfig.serveColor;
    const nextConfig = {
      matchLength,
      winningScore,
      winByTwo,
      serverMode,
      switchSides,
      carryButtons,
      autoRestart,
      showScoreButtons,
      showScoreTitles,
      backlogUrl,
      backlogPollIntervalMs,
      language,
      bgColor,
      textColor,
      borderColor,
      serveColor,
      scoreCorrectionKey: scoreCorrectionKey(),
      player1Key: player1Key(),
      player2Key: player2Key(),
      player1CorrectionKey: player1CorrectionKey(),
      player2CorrectionKey: player2CorrectionKey(),
    };

    props.setConfig(nextConfig);

    props.setMatchState((state) => ({
      ...state,
      player1: {
        ...state.player1,
        name: player1Name as string,
      },
      player2: {
        ...state.player2,
        name: player2Name as string,
      },
    }));
    localStorage.setItem("config", JSON.stringify(nextConfig));
    localStorage.setItem("player1Name", player1Name as string);
    localStorage.setItem("player2Name", player2Name as string);

    props.setMode(GameMode.Game);
  };

  // TODO: make signals for keys, wrap everything in form, make form onsubmit save config
  return (
    <form
      action="#"
      onSubmit={saveConfig}
      id="main-content"
      class="mx-auto pt-14 max-w-4xl min-h-screen text-black pb-20"
      ref={formRef}
    >
      <header class="flex justify-center w-full text-center">
        <h1 class="text-4xl font-normal font-sports">
          {t(selectedLang(), "setupYourMatch")}
        </h1>
      </header>
      <div class="mt-6 flex flex-col max-w-xs">
        <label
          for="language"
          class="font-normal tracking-wider text-black font-sports"
        >
          {t(selectedLang(), "languageLabel")}
        </label>
        <select
          id="language"
          name="language"
          data-testid="language-select"
          value={selectedLang()}
          onChange={(e) => setSelectedLang(normalizeLanguage(e.currentTarget.value))}
          class="py-2 px-4 w-full font-mono uppercase bg-white border-2 border-black focus:outline-none"
        >
          <option value="en">English (EN)</option>
          <option value="lt">Lietuvių (LT)</option>
        </select>
      </div>
      <section class="mt-6" data-testid="sport-presets">
        <h4 class="mb-1 text-2xl font-normal tracking-wider font-sports">
          {t(selectedLang(), "sportPresets")}
        </h4>
        <p class="font-mono text-sm mb-3">
          {t(selectedLang(), "sportPresetsHint")}
        </p>
        <div class="flex flex-wrap gap-2">
          {(
            [
              ["tableTennis", "presetTableTennis"],
              ["volleyball", "presetVolleyball"],
              ["badminton", "presetBadminton"],
              ["pickleball", "presetPickleball"],
              ["squash", "presetSquash"],
              ["freeCount", "presetFreeCount"],
            ] as const
          ).map(([id, labelKey]) => (
            <button
              type="button"
              data-testid={`preset-${id}`}
              onClick={() => applyPreset(id)}
              class="py-2 px-4 font-mono font-bold uppercase border-t border-l border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 selectable cursor-pointer"
              classList={{
                "bg-black text-white": isPresetActive(id),
                "bg-white text-black": !isPresetActive(id),
              }}
            >
              {t(selectedLang(), labelKey)}
            </button>
          ))}
        </div>
      </section>
      <div class="grid grid-cols-1 mt-6 md:grid-cols-2 gap-4">
        <div class="flex flex-col">
          <label
            for="player1Name"
            class="font-normal tracking-wider text-black font-sports"
          >
            {t(selectedLang(), "player1Name")}
          </label>
          <div class="border-2 border-transparent focus-within:border-black">
            <input
              type="text"
              name="player1Name"
              value={props.matchState.player1.name}
              data-testid="player1-name-input"
              id="player1Name"
              class="py-2 px-4 w-full font-mono uppercase bg-white border-2 border-black focus:outline-none"
            />
          </div>
        </div>
        <div class="flex flex-col">
          <label
            for="player2Name"
            class="font-normal tracking-wider text-black font-sports"
          >
            {t(selectedLang(), "player2Name")}
          </label>
          <div class="border-2 border-transparent focus-within:border-black">
            <input
              type="text"
              value={props.matchState.player2.name}
              data-testid="player2-name-input"
              id="player2Name"
              name="player2Name"
              class="py-2 px-4 w-full font-mono uppercase bg-white border-2 border-black focus:outline-none"
            />
          </div>
        </div>
      </div>
      <section class="mt-4">
        <h4 class="mb-2 text-2xl font-normal tracking-wider font-sports">
          {t(selectedLang(), "scoringKeys")}
        </h4>
        <div class="flex flex-col my-4 gap-y-2 gap-x-4 sm:flex-row sm:space-y-0 sm:space-x-6">
          <RecordKeyInput
            label={t(selectedLang(), "player1Scored")}
            listening={listeningFor() === Listening.Player1Key}
            onRecordKey={listenForPlayer1Key}
            keyName={player1Key()}
            testid="player1-keybind-button"
            lang={selectedLang()}
          />
          <RecordKeyInput
            label={t(selectedLang(), "player2Scored")}
            listening={listeningFor() === Listening.Player2Key}
            onRecordKey={listenForPlayer2Key}
            keyName={player2Key()}
            testid="player2-keybind-button"
            lang={selectedLang()}
          />
          <RecordKeyInput
            label={t(selectedLang(), "correctionMode")}
            listening={listeningFor() === Listening.ScoreCorrectionKey}
            onRecordKey={listenForScoreCorrectionKey}
            keyName={scoreCorrectionKey()}
            testid="correction-keybind-button"
            lang={selectedLang()}
          />
        </div>
        <details>
          <summary class="font-bold font-mono cursor-pointer">
            {t(selectedLang(), "moreInfo")}
          </summary>
          <p class="font-mono">
            {t(selectedLang(), "scoringKeysInfo")}
          </p>
        </details>
      </section>
      <section class="grid sm:grid-cols-2 mt-4 gap-4">
        <div class="flex-col flex gap-2">
          <label
            for="winningScore"
            class="text-2xl font-normal tracking-wider font-sports"
          >
            {t(selectedLang(), "winningScore")}
          </label>
          <NumberInputWithButtons
            id="winningScore"
            name="winningScore"
            default={winningScoreVal()}
            onValueChange={setWinningScoreVal}
            min={0}
            step={1}
            increaseText="+"
            decreaseText="-"
            suffixText={t(selectedLang(), "points")}
            testid="winning-score-input"
          />

          <details class="mt-2">
            <summary class="font-bold font-mono cursor-pointer">
              {t(selectedLang(), "moreInfo")}
            </summary>
            <p class="font-mono">
              {t(selectedLang(), "winningScoreInfo")}
            </p>
          </details>
        </div>
        <div class="flex flex-col gap-2">
          <label
            for="matchLength"
            class="text-2xl font-normal tracking-wider font-sports"
          >
            {t(selectedLang(), "matchLength")}
          </label>
          <NumberInputWithButtons
            id="matchLength"
            name="matchLength"
            default={matchLengthVal()}
            onValueChange={setMatchLengthVal}
            min={1}
            step={2}
            increaseText="+"
            decreaseText="-"
            suffixText={t(selectedLang(), "gamesPerMatch")}
            testid="match-length-input"
          />

          <details class="mt-2">
            <summary class="font-bold font-mono cursor-pointer">
              {t(selectedLang(), "moreInfo")}
            </summary>
            <p class="font-mono">
              {t(selectedLang(), "matchLengthInfo")}
            </p>
          </details>
        </div>
        <div class="flex flex-col">
          <h3 class="mb-2 text-2xl font-normal tracking-wider font-sports">
            {t(selectedLang(), "serverTracking")}
          </h3>
          <select
            id="serverMode"
            name="serverMode"
            data-testid="server-mode-select"
            value={serverModeVal()}
            onChange={(e) => setServerModeVal(e.currentTarget.value as ServerMode)}
            class="py-2 px-4 w-full font-mono bg-white border-2 border-black focus:outline-none"
          >
            <option value="alternate2">
              {t(selectedLang(), "serverModeAlternate2")}
            </option>
            <option value="lastScorer">
              {t(selectedLang(), "serverModeLastScorer")}
            </option>
            <option value="none">
              {t(selectedLang(), "serverModeNone")}
            </option>
          </select>
          <details class="mt-2">
            <summary class="font-bold font-mono cursor-pointer">
              {t(selectedLang(), "moreInfo")}
            </summary>
            <p class="font-mono">
              {t(selectedLang(), "serverTrackingInfo")}
            </p>
          </details>
        </div>
        <div class="flex flex-col">
          <h3 class="mb-2 text-2xl font-normal tracking-wider font-sports">
            {t(selectedLang(), "winByTwo")}
          </h3>
          <div class="flex items-center mt-4">
            <label
              for="winByTwo"
              class="flex gap-4 items-center text-xl font-normal tracking-wider font-spots"
            >
              <span>{t(selectedLang(), "winByTwoQuestion")}</span>
              <input
                type="checkbox"
                id="winByTwo"
                name="winByTwo"
                class="mr-2 w-5 h-5 text-black border-2 border-black"
                data-testid="win-by-two-input"
                checked={winByTwoVal()}
                onChange={(e) => setWinByTwoVal(e.currentTarget.checked)}
              />
            </label>
          </div>
          <details class="mt-2">
            <summary class="font-bold font-mono cursor-pointer">
              {t(selectedLang(), "moreInfo")}
            </summary>
            <p class="font-mono">
              {t(selectedLang(), "winByTwoInfo")}
            </p>
          </details>
        </div>
        <div class="flex flex-col">
          <h3 class="mb-2 text-2xl font-normal tracking-wider font-sports">
            {t(selectedLang(), "switchSides")}
          </h3>
          <div class="flex items-center mt-4">
            <label
              for="switchSides"
              class="flex gap-4 items-center text-xl font-normal tracking-wider font-spots"
            >
              <span>{t(selectedLang(), "switchSidesQuestion")}</span>
              <input
                type="checkbox"
                id="switchSides"
                name="switchSides"
                class="mr-2 w-5 h-5 text-black border-2 border-black"
                data-testid="switch-sides-input"
                checked={switchSidesVal()}
                onChange={(e) => setSwitchSidesVal(e.currentTarget.checked)}
              />
            </label>
          </div>
          <details class="mt-2">
            <summary class="font-bold font-mono cursor-pointer">
              {t(selectedLang(), "moreInfo")}
            </summary>
            <p class="font-mono">
              {t(selectedLang(), "switchSidesInfo")}
            </p>
          </details>
        </div>
        <div class="flex flex-col">
          <h3 class="mb-2 text-2xl font-normal tracking-wider font-sports">
            {t(selectedLang(), "carryButtons")}
          </h3>
          <div class="flex items-center mt-4">
            <label
              for="carryButtons"
              class="flex gap-4 items-center text-xl font-normal tracking-wider font-spots"
            >
              <span>{t(selectedLang(), "carryButtonsQuestion")}</span>
              <input
                type="checkbox"
                id="carryButtons"
                name="carryButtons"
                class="mr-2 w-5 h-5 text-black border-2 border-black"
                data-testid="carry-buttons-input"
                checked={props.config.carryButtons}
              />
            </label>
          </div>
          <details class="mt-2">
            <summary class="font-bold font-mono cursor-pointer">
              {t(selectedLang(), "moreInfo")}
            </summary>
            <p class="font-mono">
              {t(selectedLang(), "carryButtonsInfo")}
            </p>
          </details>
        </div>
        <div class="flex flex-col">
          <h3 class="mb-2 text-2xl font-normal tracking-wider font-sports">
            {t(selectedLang(), "autoRestart")}
          </h3>
          <div class="flex items-center mt-4">
            <label
              for="autoRestart"
              class="flex gap-4 items-center text-xl font-normal tracking-wider font-spots"
            >
              <span>{t(selectedLang(), "autoRestartQuestion")}</span>
              <input
                type="checkbox"
                id="autoRestart"
                name="autoRestart"
                class="mr-2 w-5 h-5 text-black border-2 border-black"
                data-testid="auto-restart-input"
                checked={props.config.autoRestart}
              />
            </label>
          </div>
          <details class="mt-2">
            <summary class="font-bold font-mono cursor-pointer">
              {t(selectedLang(), "moreInfo")}
            </summary>
            <p class="font-mono">
              {t(selectedLang(), "autoRestartInfo")}
            </p>
          </details>
        </div>
        <div class="flex flex-col">
          <h3 class="mb-2 text-2xl font-normal tracking-wider font-sports">
            {t(selectedLang(), "scoreButtons")}
          </h3>
          <div class="flex items-center mt-4">
            <label
              for="showScoreButtons"
              class="flex gap-4 items-center text-xl font-normal tracking-wider font-spots"
            >
              <span>{t(selectedLang(), "showScoreButtonsQuestion")}</span>
              <input
                type="checkbox"
                id="showScoreButtons"
                name="showScoreButtons"
                class="mr-2 w-5 h-5 text-black border-2 border-black"
                data-testid="show-score-buttons-input"
                checked={props.config.showScoreButtons}
              />
            </label>
          </div>
          <details class="mt-2">
            <summary class="font-bold font-mono cursor-pointer">
              {t(selectedLang(), "moreInfo")}
            </summary>
            <p class="font-mono">
              {t(selectedLang(), "showScoreButtonsInfo")}
            </p>
          </details>
        </div>
        <div class="flex flex-col">
          <h3 class="mb-2 text-2xl font-normal tracking-wider font-sports">
            {t(selectedLang(), "scoreTitles")}
          </h3>
          <div class="flex items-center mt-4">
            <label
              for="showScoreTitles"
              class="flex gap-4 items-center text-xl font-normal tracking-wider font-spots"
            >
              <span>{t(selectedLang(), "showScoreTitlesQuestion")}</span>
              <input
                type="checkbox"
                id="showScoreTitles"
                name="showScoreTitles"
                class="mr-2 w-5 h-5 text-black border-2 border-black"
                data-testid="show-score-titles-input"
                checked={props.config.showScoreTitles ?? true}
              />
            </label>
          </div>
          <details class="mt-2">
            <summary class="font-bold font-mono cursor-pointer">
              {t(selectedLang(), "moreInfo")}
            </summary>
            <p class="font-mono">
              {t(selectedLang(), "showScoreTitlesInfo")}
            </p>
          </details>
        </div>
        <div class="flex-col" data-testid="advanced-config">
          <h4 class="mb-2 text-2xl font-normal tracking-wider font-sports">
            {t(selectedLang(), "instantCorrectionKeys")}
          </h4>
          <div class="flex flex-col my-4 gap-y-2 gap-x-4 sm:flex-row sm:space-y-0 sm:space-x-6">
            <RecordKeyInput
              label={t(selectedLang(), "player1Correction")}
              listening={listeningFor() === Listening.Player1CorrectionKey}
              onRecordKey={listenForPlayer1CorrectionKey}
              keyName={player1CorrectionKey()}
              testid="player1-correction-keybind-button"
              lang={selectedLang()}
            />
            <RecordKeyInput
              label={t(selectedLang(), "player2Correction")}
              listening={listeningFor() === Listening.Player2CorrectionKey}
              onRecordKey={listenForPlayer2CorrectionKey}
              keyName={player2CorrectionKey()}
              testid="player2-correction-keybind-button"
              lang={selectedLang()}
            />
          </div>
          <details>
            <summary class="font-bold font-mono cursor-pointer">
              {t(selectedLang(), "moreInfo")}
            </summary>
            <p class="font-mono">
              {t(selectedLang(), "instantCorrectionInfo")}
            </p>
          </details>
        </div>
        <div class="flex flex-col sm:col-span-2" data-testid="backlog-config">
          <h4 class="mb-2 text-2xl font-normal tracking-wider font-sports">
            {t(selectedLang(), "gameFlowBacklog")}
          </h4>
          <div class="flex flex-col gap-2">
            <label
              for="backlogUrl"
              class="font-normal tracking-wider text-black font-sports"
            >
              {t(selectedLang(), "backlogUrl")}
            </label>
            <div class="border-2 border-transparent focus-within:border-black">
              <input
                type="text"
                name="backlogUrl"
                value={props.config.backlogUrl || ""}
                data-testid="backlog-url-input"
                id="backlogUrl"
                placeholder="https://example.com/api/events"
                class="py-2 px-4 w-full font-mono bg-white border-2 border-black focus:outline-none"
              />
            </div>
            <p class="font-mono text-sm" data-testid="backlog-hash-notice">
              {t(selectedLang(), "backlogHashNotice")}
            </p>
            <label
              for="backlogPollIntervalMs"
              class="mt-2 font-normal tracking-wider text-black font-sports"
            >
              {t(selectedLang(), "backlogPollInterval")}
            </label>
            <select
              id="backlogPollIntervalMs"
              name="backlogPollIntervalMs"
              data-testid="backlog-poll-interval-select"
              value={String(props.config.backlogPollIntervalMs ?? 500)}
              class="py-2 px-4 w-full max-w-xs font-mono bg-white border-2 border-black focus:outline-none"
            >
              <option value="500">0.5 s</option>
              <option value="1000">1 s</option>
              <option value="1500">1.5 s</option>
            </select>
          </div>
          <details class="mt-2">
            <summary class="font-bold font-mono cursor-pointer">
              {t(selectedLang(), "moreInfo")}
            </summary>
            <p class="font-mono">
              {t(selectedLang(), "backlogInfo")}
            </p>
          </details>
        </div>
        <div class="flex flex-col" data-testid="colors-config">
          <h4 class="mb-2 text-2xl font-normal tracking-wider font-sports">
            {t(selectedLang(), "colorsSection")}
          </h4>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label class="flex flex-col gap-1 font-mono text-sm font-bold">
              <span>{t(selectedLang(), "bgColor")}</span>
              <input
                type="color"
                name="bgColor"
                id="bgColor"
                data-testid="bg-color-input"
                value={bgColorVal()}
                onInput={(e) => setBgColorVal(e.currentTarget.value)}
                class="w-full h-10 p-1 bg-white border-2 border-black cursor-pointer"
              />
            </label>
            <label class="flex flex-col gap-1 font-mono text-sm font-bold">
              <span>{t(selectedLang(), "textColor")}</span>
              <input
                type="color"
                name="textColor"
                id="textColor"
                data-testid="text-color-input"
                value={textColorVal()}
                onInput={(e) => setTextColorVal(e.currentTarget.value)}
                class="w-full h-10 p-1 bg-white border-2 border-black cursor-pointer"
              />
            </label>
            <label class="flex flex-col gap-1 font-mono text-sm font-bold">
              <span>{t(selectedLang(), "borderColor")}</span>
              <input
                type="color"
                name="borderColor"
                id="borderColor"
                data-testid="border-color-input"
                value={borderColorVal()}
                onInput={(e) => setBorderColorVal(e.currentTarget.value)}
                class="w-full h-10 p-1 bg-white border-2 border-black cursor-pointer"
              />
            </label>
            <label class="flex flex-col gap-1 font-mono text-sm font-bold">
              <span>{t(selectedLang(), "serveColor")}</span>
              <input
                type="color"
                name="serveColor"
                id="serveColor"
                data-testid="serve-color-input"
                value={serveColorVal()}
                onInput={(e) => setServeColorVal(e.currentTarget.value)}
                class="w-full h-10 p-1 bg-white border-2 border-black cursor-pointer"
              />
            </label>
          </div>
          <div
            class="mt-3 p-3 flex items-center justify-around font-sports text-xl border-2"
            style={{
              "background-color": bgColorVal(),
              color: textColorVal(),
              "border-color": borderColorVal(),
            }}
          >
            <span
              class="px-3 pb-1 border-b-4"
              style={{ "border-color": borderColorVal(), color: serveColorVal() }}
            >
              P1 · 11
            </span>
            <span class="h-8 border-r-2" style={{ "border-color": borderColorVal() }}></span>
            <span class="px-3 pb-1 border-b-4" style={{ "border-color": borderColorVal() }}>
              P2 · 9
            </span>
          </div>
          <div class="mt-3">
            <button
              type="button"
              onClick={resetColors}
              data-testid="reset-colors-button"
              class="py-1.5 px-4 font-mono text-sm font-bold text-black uppercase bg-white border-t border-l border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 selectable cursor-pointer"
            >
              {t(selectedLang(), "resetColors")}
            </button>
          </div>
          <details class="mt-2">
            <summary class="font-bold font-mono cursor-pointer">
              {t(selectedLang(), "moreInfo")}
            </summary>
            <p class="font-mono">
              {t(selectedLang(), "colorsInfo")}
            </p>
          </details>
        </div>
        {import.meta.env?.PUBLIC_TASMOTA_BUILD !== "1" && (
          <div class="flex flex-col" data-testid="esp32-flash-section">
            <h4 class="mb-2 text-2xl font-normal tracking-wider font-sports">
              {t(selectedLang(), "flashSectionTitle")}
            </h4>
            <p class="font-mono mb-4">
              {t(selectedLang(), "flashSectionInfo")}
            </p>
            <div>
              <a
                href={`${import.meta.env.BASE_URL.replace(/\/?$/, "/")}flash`}
                target="_blank"
                data-testid="flash-button"
                class="inline-block py-2 px-6 font-mono text-lg font-bold text-black uppercase bg-white border-t border-l border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 selectable"
              >
                {t(selectedLang(), "flashDevice")}
              </a>
            </div>
          </div>
        )}
      </section>
      <section class="flex justify-start flex-row-reverse mx-auto gap-x-4 mb-8">
        <button
          class="py-2 px-8 font-mono text-2xl font-bold text-black uppercase bg-green-600 border-t-0 border-l-0 border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 selectable"
          title={t(selectedLang(), "done")}
          data-testid="setup-done-button"
          type="submit"
        >
          {t(selectedLang(), "done")}
        </button>
        <button
          class="py-2 px-8 font-mono text-2xl font-bold text-black uppercase bg-red-600 border-t-0 border-l-0 border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 selectable"
          title={t(selectedLang(), "cancel")}
          type="button"
          onClick={() => props.setMode(GameMode.Game)}
        >
          {t(selectedLang(), "cancel")}
        </button>
      </section>
    </form>
  );
}

interface RecordKeyInputProps {
  listening: boolean;
  keyName: string;
  label: string;
  onRecordKey: Function;
  testid: string;
  lang: Language;
}

function RecordKeyInput(props: RecordKeyInputProps) {
  return (
    <div class="flex flex-col gap-y-2 items-center">
      <h6 class="tracking-wider text-left text-black font-sports">
        {props.label}
      </h6>
      <div class="w-32 text-center bg-gray-200 py-1 font-bold border-2 border-black">
        {props.listening ? t(props.lang, "recording") : props.keyName}
      </div>
      <button
        class="py-2 px-4 font-mono font-bold text-black uppercase bg-white border-t-0 border-l-0 border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 selectable"
        data-testid={props.testid}
        type="button"
        onClick={() => props.onRecordKey()}
      >
        {t(props.lang, "recordKey")}
      </button>
    </div>
  );
}

interface NumberInputWithButtonProps {
  default: number;
  onValueChange?: (val: number) => void;
  min: number;
  step: number;
  name: string;
  increaseText: string;
  decreaseText: string;
  id: string;
  suffixText: string;
  testid: string;
}

function NumberInputWithButtons(props: NumberInputWithButtonProps) {
  let inputRef!: HTMLInputElement;
  createEffect(() => {
    const val = props.default;
    if (inputRef && parseInt(inputRef.value, 10) !== val) {
      inputRef.value = `${val}`;
    }
  });
  const increase = () => {
    const next = parseInt(inputRef.value, 10) + props.step;
    const val = isNaN(next) ? props.default : next;
    inputRef.value = `${val}`;
    props.onValueChange?.(val);
  };
  const decrease = () => {
    const next = parseInt(inputRef.value, 10) - props.step;
    const val = next < props.min ? props.min : isNaN(next) ? props.default : next;
    inputRef.value = `${val}`;
    props.onValueChange?.(val);
  };

  return (
    <div class="flex">
      <button
        class="py-2 px-4 mr-2 font-mono font-bold text-black uppercase bg-white border-t-0 border-l-0 border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 selectable"
        type="button"
        onClick={decrease}
      >
        {props.decreaseText}
      </button>
      <div class="border-2 border-transparent focus-within:border-black">
        <div class="py-2 px-4 bg-white border-2 border-black">
          <input
            type="number"
            id={props.id}
            name={props.name}
            class="w-12 font-mono uppercase focus:outline-none"
            data-testid={props.testid}
            step={props.step}
            min={props.min}
            value={props.default}
            onInput={(e) => {
              const v = parseInt(e.currentTarget.value, 10);
              if (!isNaN(v)) props.onValueChange?.(v);
            }}
            ref={inputRef}
          />
          <span
            class="font-mono italic text-gray-800 uppercase"
            onClick={() => inputRef.focus()}
          >
            {props.suffixText}
          </span>
        </div>
      </div>
      <button
        class="py-2 px-4 ml-2 font-mono font-bold text-black bg-white border-t-0 border-l-0 border-r-4 border-b-4 border-black active:border-r-0 active:border-b-0 active:border-t-4 active:border-l-4 selectable"
        type="button"
        onClick={increase}
      >
        {props.increaseText}
      </button>
    </div>
  );
}
