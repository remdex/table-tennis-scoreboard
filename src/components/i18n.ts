export type Language = "en" | "lt";

export function normalizeLanguage(val?: string | null): Language {
  return val?.toLowerCase() === "lt" ? "lt" : "en";
}

export const defaultLanguage: Language = normalizeLanguage(
  import.meta.env?.PUBLIC_DEFAULT_LANG
);

const translations = {
  en: {
    // Default player names
    player1Default: "Player 1",
    player2Default: "Player 2",

    // Menu
    menu: "Menu",
    correction: "Correction",
    correctionComplete: "Correction Complete",
    help: "Help",
    setup: "Setup",
    flashDevice: "Flash ESP32-C6",
    flashSectionTitle: "ESP32-C6 Firmware",
    flashSectionInfo:
      "Flash the standalone ESP32-C6 (N16 / N8, EN / LT) Zigbee scoreboard firmware directly from Chrome or Edge over USB.",
    fullscreen: "Fullscreen",
    languageLabel: "Language",
    soundLocked: "Tap to enable sound",
    soundReady: "Sound on",

    // PlayerScore
    score: "Score",
    games: "Games",
    willServe: "{name} Will Serve",
    serves: "{name} Serves",
    swapSides: "Swap Sides",
    scored: "{name} Scored",
    subtractPoint: "Subtract point from {name}",

    // GameOver
    wins: "{name} Wins!",
    finalScore: "Final Score",
    autoRestartIn: "Auto-restart in {seconds} seconds...",
    pressAnyKeyNow: "Press any key to start now",
    pressAnyKeyNewGame:
      "Press any key or click the button below to start a new game",
    newGame: "New Game",
    undoLastPoint: "Undo Last Point",

    // MatchOver
    winsTheMatch: "Wins the Match",
    finalStanding: "Final Standing",
    pressAnyKeyNewMatch:
      "Press any key or click the button below to start a new match",
    newMatch: "New Match",

    // SwitchingSides
    switchEnds: "Switch Ends",
    timeToSwitchEnds: "It's time to switch ends",
    pressAnyKeyNextGame: "Press any key to start the next game...",
    pressAnyKeyStartNewMatch: "Press any key to start the new match...",
    autoStartingIn: "Auto-starting in {seconds} seconds...",
    startGame: "Start Game",
    startMatch: "Start Match",

    // Setup
    setupYourMatch: "Setup Your Match",
    sportPresets: "Sport Preset",
    sportPresetsHint: "Click a sport to fill recommended rules (you can still customize any setting below).",
    presetTableTennis: "Table Tennis",
    presetVolleyball: "Volleyball",
    presetBadminton: "Badminton",
    presetPickleball: "Pickleball",
    presetSquash: "Squash",
    presetFreeCount: "Basketball / Football",
    serverTracking: "Server Tracking",
    serverModeAlternate2: "Alternate every 2 points (Table Tennis)",
    serverModeLastScorer: "Last scorer serves (Volleyball / Badminton)",
    serverModeNone: "Off (Basketball / Football)",
    serverTrackingInfo:
      "Choose how the serving indicator behaves, or turn it off for sports without a server.",
    winByTwo: "Win by Two",
    winByTwoQuestion: "Require 2-point lead to win?",
    winByTwoInfo:
      "When enabled, a player must lead by at least 2 points to win a game (deuce rule). Ignored when Winning Score is 0.",
    player1Name: "Player 1 Name",
    player2Name: "Player 2 Name",
    scoringKeys: "Scoring Keys",
    player1Scored: "Player 1 Scored",
    player2Scored: "Player 2 Scored",
    correctionMode: "Correction Mode",
    moreInfo: "More info",
    scoringKeysInfo:
      "You can use this app with some sort of remote control (bluetooth presentation remote works well). Click record below each input to set up different keys.",
    winningScore: "Winning Score",
    points: "points",
    winningScoreInfo:
      "Minimum winning score for the game. Set to 0 for unlimited free-counting (e.g. Basketball or Football). Default is 11.",
    matchLength: "Match Length",
    gamesPerMatch: "games per match",
    matchLengthInfo:
      "Number of games in a match, which is usually five or seven. This number must be odd so there are no ties.",
    switchSides: "Switch Sides",
    switchSidesQuestion: "Switch Sides?",
    switchSidesInfo:
      "It is traditional to switch sides between games in a match. The scoreboard can swap sides to match if you want.",
    carryButtons: "Carry Buttons",
    carryButtonsQuestion: "Players carry buttons with them?",
    carryButtonsInfo:
      "When checked, each button always scores for its assigned player. When unchecked (default), buttons stay fixed on each side of the table—when sides are swapped, received payload button clicks will automatically score for the player now on that side.",
    autoRestart: "Auto Restart",
    autoRestartQuestion: "Auto Restart Games/Matches?",
    autoRestartInfo:
      "When enabled, games and matches will automatically restart after 5 seconds. Disable this if you want to manually control when to start the next game or match.",
    scoreButtons: "Score Buttons",
    showScoreButtonsQuestion: "Show Score Buttons?",
    showScoreButtonsInfo:
      "Show or hide the score buttons below each score. You can always click the score number itself to add or subtract points.",
    scoreTitles: "Score & Games Titles",
    showScoreTitlesQuestion: "Show Score & Games titles?",
    showScoreTitlesInfo:
      "Show or hide the 'Score' and 'Games' headings above the numbers. The active server is always highlighted on the player's name.",
    instantCorrectionKeys: "Instant Correction Keys",
    player1Correction: "Player 1 Correction",
    player2Correction: "Player 2 Correction",
    instantCorrectionInfo:
      "If you have more keys available, you might want to bind keys to make corrections instantly with a single keybind instead of having to go to correction mode.",
    gameFlowBacklog: "Game Flow Backlog",
    backlogUrl: "Backlog URL",
    backlogPollInterval: "Polling Interval",
    backlogInfo:
      "Enter a URL that returns game events in JSON format. The system will poll this URL for new events.",
    backlogHashNotice:
      "Tip: add your own unique hash to the URL (e.g. https://tt.qu.lt/payload.php?hash=YOUR_HASH) so your events stay separate from other users. Generate a long random value (1–64 chars: A–Z, a–z, 0–9, _ or -), e.g. with `openssl rand -hex 8`, and use the same hash in your buttons/sender. Anyone who knows the hash can send events to your scoreboard, so keep it private.",
    done: "Done",
    cancel: "Cancel",
    colorsSection: "Colors",
    bgColor: "Background Color",
    textColor: "Text Color",
    borderColor: "Main Borders Color",
    serveColor: "Server Color",
    resetColors: "Reset Colors",
    colorsInfo:
      "Customize the scoreboard background, text, and main border colors in game mode.",
    recording: "Recording...",
    recordKey: "Record Key",
  },
  lt: {
    // Default player names
    player1Default: "1 žaidėjas",
    player2Default: "2 žaidėjas",

    // Menu
    menu: "Meniu",
    correction: "Korekcija",
    correctionComplete: "Baigti korekciją",
    help: "Pagalba",
    setup: "Nustatymai",
    flashDevice: "Įrašyti ESP32-C6",
    flashSectionTitle: "ESP32-C6 programinė įranga",
    flashSectionInfo:
      "Įrašykite atskirą ESP32-C6 (N16 / N8, EN / LT) Zigbee švieslentės programinę įrangą tiesiai iš Chrome arba Edge naršyklės per USB.",
    fullscreen: "Visas ekranas",
    languageLabel: "Kalba",
    soundLocked: "Paspauskite garsui įjungti",
    soundReady: "Garsas įjungtas",

    // PlayerScore
    score: "Taškai",
    games: "Setai",
    willServe: "{name} paduos",
    serves: "{name} paduoda",
    swapSides: "Keisti puses",
    scored: "{name} pelnė tašką",
    subtractPoint: "Atimti tašką iš {name}",

    // GameOver
    wins: "{name} laimėjo!",
    finalScore: "Galutinis rezultatas",
    autoRestartIn: "Automatinis paleidimas po {seconds} sek...",
    pressAnyKeyNow: "Paspauskite bet kurį klavišą, kad pradėtumėte dabar",
    pressAnyKeyNewGame:
      "Paspauskite bet kurį klavišą arba mygtuką žemiau naujam setui pradėti",
    newGame: "Naujas setas",
    undoLastPoint: "Atšaukti paskutinį tašką",

    // MatchOver
    winsTheMatch: "Laimėjo mačą",
    finalStanding: "Galutinė įskaita",
    pressAnyKeyNewMatch:
      "Paspauskite bet kurį klavišą arba mygtuką žemiau naujam mačui pradėti",
    newMatch: "Naujas mačas",

    // SwitchingSides
    switchEnds: "Keiskite puses",
    timeToSwitchEnds: "Laikas pasikeisti pusėmis",
    pressAnyKeyNextGame: "Paspauskite bet kurį klavišą kitam setui pradėti...",
    pressAnyKeyStartNewMatch:
      "Paspauskite bet kurį klavišą naujam mačui pradėti...",
    autoStartingIn: "Automatinis startas po {seconds} sek...",
    startGame: "Pradėti setą",
    startMatch: "Pradėti mačą",

    // Setup
    setupYourMatch: "Mačo nustatymai",
    sportPresets: "Sporto šakos šablonas",
    sportPresetsHint: "Pasirinkite sporto šaką rekomenduojamoms taisyklėms užpildyti (visus nustatymus galite keisti žemiau).",
    presetTableTennis: "Stalo tenisas",
    presetVolleyball: "Tinklinis",
    presetBadminton: "Badmintonas",
    presetPickleball: "Piklbolas",
    presetSquash: "Skvošas",
    presetFreeCount: "Krepšinis / Futbolas",
    serverTracking: "Padavimo rodymas",
    serverModeAlternate2: "Kas 2 taškus (Stalo tenisas)",
    serverModeLastScorer: "Paduoda pelnęs tašką (Tinklinis / Badmintonas)",
    serverModeNone: "Išjungta (Krepšinis / Futbolas)",
    serverTrackingInfo:
      "Pasirinkite, kaip rodomas paduodantis žaidėjas, arba išjunkite sporto šakoms be padavimo.",
    winByTwo: "2 taškų skirtumas",
    winByTwoQuestion: "Reikalingas 2 taškų skirtumas pergalei?",
    winByTwoInfo:
      "Kai įjungta, setui laimėti reikalingas bent 2 taškų pranašumas. Netaikoma, kai pergalės taškai nustatyti į 0.",
    player1Name: "1 žaidėjo vardas",
    player2Name: "2 žaidėjo vardas",
    scoringKeys: "Taškų klavišai",
    player1Scored: "1 žaidėjo taškas",
    player2Scored: "2 žaidėjo taškas",
    correctionMode: "Korekcijos režimas",
    moreInfo: "Daugiau informacijos",
    scoringKeysInfo:
      "Galite naudoti belaidį pultelį (puikiai tinka pristatymų pultelis). Spustelėkite „Įrašyti klavišą“ po kiekvienu lauku, kad priskirtumėte klavišus.",
    winningScore: "Pergalės taškai",
    points: "taškų",
    winningScoreInfo:
      "Minimalus taškų skaičius setui laimėti. Nustatykite 0, jei nenorite taškų limito (pvz., krepšiniui ar futbolui). Numatyta – 11.",
    matchLength: "Mačo ilgis",
    gamesPerMatch: "setų mače",
    matchLengthInfo:
      "Setų skaičius mače, paprastai 5 arba 7. Skaičius turi būti nelyginis, kad nebūtų lygiųjų.",
    switchSides: "Pusių keitimas",
    switchSidesQuestion: "Keisti puses?",
    switchSidesInfo:
      "Įprastai žaidėjai keičiasi pusėmis po kiekvieno seto. Švieslentė gali automatiškai sukeisti puses.",
    carryButtons: "Mygtukų nešiojimas",
    carryButtonsQuestion: "Žaidėjai nešasi mygtukus su savimi?",
    carryButtonsInfo:
      "Kai pažymėta, kiekvienas mygtukas visada skaičiuoja taškus priskirtam žaidėjui. Kai atžymėta (numatyta), mygtukai lieka prie stalo pusių – pasikeitus pusėmis, gauti mygtukų paspaudimai automatiškai skaičiuosis tos pusės žaidėjui.",
    autoRestart: "Automatinis paleidimas",
    autoRestartQuestion: "Automatiškai pradėti naują setą/mačą?",
    autoRestartInfo:
      "Kai įjungta, setai ir mačai automatiškai pradedami po 5 sekundžių. Išjunkite, jei norite pradėti rankiniu būdu.",
    scoreButtons: "Taškų mygtukai",
    showScoreButtonsQuestion: "Rodyti taškų mygtukus?",
    showScoreButtonsInfo:
      "Rodyti arba slėpti taškų mygtukus po rezultatu. Taškus visada galite pridėti arba atimti paspaudę ant paties skaičiaus.",
    scoreTitles: "Taškų ir setų antraštės",
    showScoreTitlesQuestion: "Rodyti „Taškai“ ir „Setai“ antraštes?",
    showScoreTitlesInfo:
      "Rodyti arba slėpti „Taškai“ ir „Setai“ užrašus virš skaičių. Paduodantis žaidėjas visada paryškinamas jo vardo spalva.",
    instantCorrectionKeys: "Greitos korekcijos klavišai",
    player1Correction: "1 žaidėjo korekcija",
    player2Correction: "2 žaidėjo korekcija",
    instantCorrectionInfo:
      "Jei turite daugiau klavišų, galite priskirti atskirus klavišus greitam taško atėmimui neįjungiant korekcijos režimo.",
    gameFlowBacklog: "Įvykių srautas (Backlog)",
    backlogUrl: "Backlog URL",
    backlogPollInterval: "Tikrinimo intervalas",
    backlogInfo:
      "Įveskite URL, grąžinantį žaidimo įvykius JSON formatu. Sistema automatiškai tikrins šį URL dėl naujų įvykių.",
    backlogHashNotice:
      "Patarimas: pridėkite savo unikalų hash į URL (pvz., https://tt.qu.lt/payload.php?hash=JUSU_HASH), kad jūsų įvykiai nesimaišytų su kitų vartotojų. Sugeneruokite ilgą atsitiktinę reikšmę (1–64 simboliai: A–Z, a–z, 0–9, _ arba -), pvz., su `openssl rand -hex 8`, ir naudokite tą patį hash savo mygtukuose/siuntėjuje. Kas žino hash, gali siųsti įvykius į jūsų rezultatų lentą, todėl laikykite jį paslaptyje.",
    done: "Išsaugoti",
    cancel: "Atšaukti",
    colorsSection: "Spalvos",
    bgColor: "Fono spalva",
    textColor: "Teksto spalva",
    borderColor: "Pagrindinių linijų spalva",
    serveColor: "Paduodančiojo spalva",
    resetColors: "Atstatyti spalvas",
    colorsInfo:
      "Pasirinkite švieslentės fono, teksto ir pagrindinių linijų spalvas žaidimo režime.",
    recording: "Laukiama...",
    recordKey: "Įrašyti klavišą",
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

export function t(
  lang: Language,
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const dict = translations[lang] ?? translations.en;
  let text: string = dict[key] ?? translations.en[key];
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(`{${k}}`, String(v));
    }
  }
  return text;
}
