*Kalba: [English](README.md) | **Lietuvių***

# Patobulinimai

* Pristatymas, kaip viskas veikia – https://youtu.be/yradHw2KmRI
* Pažiūrėkite, kaip naudojama gyvai – https://youtu.be/vLBiCExWjcY
* Gyva versija – https://tt.qu.lt/
* Įrašymas per naršyklę vienu paspaudimu (ESP32-C6 N16 / N8, EN / LT) – https://tt.qu.lt/flash/


# Kokiems žaidimams galima naudoti?

Nors iš pradžių sukurta **stalo tenisui**, tai universali **dviejų žaidėjų arba dviejų komandų skaitmeninė švieslentė**, tinkanti beveik bet kuriam taškais skaičiuojamam sportui ar žaidimui. Ją galima naudoti tiesiog bet kurioje naršyklėje (telefone, planšetėje/iPad, kompiuteryje ar televizoriuje – liečiant ekraną, pele, klaviatūra ar „Bluetooth“ pulteliu) arba be rankų su belaidžiais **Sonoff SNZB-01P** Zigbee mygtukais (100 % lokaliai su **ESP32-C6** arba internetu per `https://tt.qu.lt/`).

Pasirinkite paruoštą **vieno paspaudimo šabloną** skiltyje **Nustatymai → Sporto šakos šablonas** arba laisvai susikonfigūruokite savo taisykles:

| Sporto šaka / Žaidimas | Paruoštos šablono taisyklės | Kiti tinkantys panašūs žaidimai |
| --- | --- | --- |
| **Stalo tenisas** *(numatyta)* | Iki 11 taškų, 2 taškų skirtumas, iki 5 setų, padavimas kas 2 taškus (esant lygiosioms – kas 1), pusių keitimas | Klasikinis 21 taško stalo tenisas (nustatykite Pergalės taškus į `21`) |
| **Tinklinis** | Iki 25 taškų, 2 taškų skirtumas, iki 5 setų, paduoda paskutinį tašką pelnęs žaidėjas, pusių keitimas | Paplūdimio tinklinis (iki 21 taško, iki 3 setų), pėdtinklinis (footvolley) |
| **Badmintonas** | Iki 21 taško, 2 taškų skirtumas, iki 3 setų, paduoda paskutinį tašką pelnęs žaidėjas, pusių keitimas | Krosmintonas (speedminton), mėgėjiški tinklo žaidimai |
| **Piklbolas (Pickleball)** | Iki 11 taškų, 2 taškų skirtumas, iki 3 setų, paduoda paskutinį tašką pelnęs žaidėjas, pusių keitimas | Vienetų / dvejetų piklbolas (rally taškų skaičiavimas), kiemo rakečių žaidimai |
| **Skvošas (Squash)** | Iki 11 taškų, 2 taškų skirtumas, iki 5 setų, paduoda paskutinį tašką pelnęs žaidėjas (PAR-11), be pusių keitimo | Raketbolas (nustatykite Pergalės taškus į `15`), Squash-57 |
| **Krepšinis / Futbolas** | Be taškų limito (`Pergalės taškai = 0`), vienas žaidimas (be setų stulpelio), padavimo rodymas išjungtas, triženkliai rezultatai (`100+`) automatiškai sumažinami | Salės futbolas (futsal), rankinis, ledo / grindų ritulys, regbis, lėkščiasvydis, stalo futbolas, cornhole, biliardas, stalo ir kortų žaidimai |
| **Laisvi nustatymai** | Laisvai derinkite **Pergalės taškus** (`0` = be limito), **2 taškų skirtumą**, **Mačo ilgį** (nuo 1 iki bet kokio nelyginio setų skaičiaus), **Padavimo rodymą** (`Kas 2 taškus` / `Paduoda pelnęs tašką` / `Išjungta`), **Pusių keitimą** ir **Mygtukų nešiojimą** | Bet kuris 2 žaidėjų ar 2 komandų taškais skaičiuojamas žaidimas |

**Veikia su visais žaidimais:**
- **Įvairūs valdymo būdai:** Jutiklinis ekranas / pelė, konfigūruojami klaviatūros ar „Bluetooth“ prezentacijų pultelio klavišai arba belaidžiai Zigbee mygtukai (`Vienas paspaudimas` = +1, `Dvigubas` = −1, `Ilgas palaikymas` = Naujas žaidimas).
- **Balso pranešimai ir kalbos:** Įgarsintas rezultato skelbimas ir sąsaja **anglų (`EN`)** bei **lietuvių (`LT`)** kalbomis.
- **Pritaikoma išvaizda:** Keičiami žaidėjų / komandų pavadinimai, spalvos (fonas, tekstas, rėmeliai, padavimo indikatorius), pasirenkami ekrano taškų mygtukai, viso ekrano režimas ir automatinis triženklių rezultatų (`100+`) mastelio pritaikymas.


# Paprastas įrašymas per naršyklę (be jokių programų)

Turite naują **ESP32-C6-N16** (16 MB) arba **ESP32-C6-N8** (8 MB) plokštę? Įrašykite programinę įrangą tiesiai per naršyklę per ~30 sekundžių – nereikia nieko siųstis ar diegti:

1. Prijunkite ESP32-C6 prie kompiuterio per USB *(jei įrenginys neatsiranda, laikykite **`BOOT`** mygtuką prijungdami kabelį arba paspausdami **`RST`**)*.
2. Atidarykite **[https://tt.qu.lt/flash/](https://tt.qu.lt/flash/)** kompiuterinėje **Google Chrome** arba **Microsoft Edge** naršyklėje *(nuorodą taip pat rasite **Nustatymai → ESP32-C6 programinė įranga → Įrašyti ESP32-C6**)*.
3. Pasirinkite plokštę (**N16** arba **N8**) ir kalbą (**EN** arba **LT**), paspauskite **Connect & Flash ESP32-C6**, pasirinkite USB prievadą ir palaukite, kol baigsis įrašymas.
4. Paspauskite **`RST`** mygtuką ant plokštės ir atlikite 4 žingsnius žemiau!

> **Patarimas – patikimiausias įrašymo būdas (CLI / AI asistentas):** Įrašymas per naršyklę (Web Serial) yra patogus, tačiau patikimiausias būdas yra per komandinę eilutę (`esptool.py`). Jei nenorite patys ieškoti USB prievadų ar rašyti komandų, įsidiekite AI komandinės eilutės įrankį, pvz., **Google Antigravity (`agy`)** arba **Gemini CLI**, prijunkite ESP32-C6 ir tiesiog paprašykite įrašyti programinę įrangą – jis pats ras tinkamą prievadą, prireikus įdiegs `esptool` ir įrašys failą už jus.

# Labai paprastos instrukcijos, jei jau turite įrašytą ESP32-C6-N16/N8

Jau turite **ESP32-C6-N16/N8** su įrašyta programine įranga ir du **Sonoff SNZB-01P** Zigbee mygtukus? Atlikite šiuos 4 žingsnius – nereikia jokio programavimo ar įrašymo:

1. **Prijunkite USB maitinimą**
   - Prijunkite ESP32-C6 prie bet kokio USB įkroviklio, išorinės baterijos (power bank), telefono ar televizoriaus USB lizdo. *(Pastaba: ESP32-C6 plokštė turi du USB lizdus – jungiant prie mobiliojo telefono, naudokite **`CH343`** lizdą.)*
   - **Patarimas dėl išorinės baterijos (power bank):** Naudokite **USB-C į USB-C** laidą, o ne USB-A į USB-C – USB-A lizdai gali veikti nepatikimai arba tinkamai nemaitinti plokštės.
   - LED lemputė užsidegs **nuolat geltonai** (įsijungia), o tada pradės **lėtai mirksėti mėlynai** (paruošta Wi-Fi nustatymui).
2. **Prijunkite prie Wi-Fi**
   - Telefone ar kompiuteryje prisijunkite prie atviro Wi-Fi tinklo **`TableTennis-Setup`** (be slaptažodžio).
   - Naršyklėje atidarykite **`http://192.168.4.1/`**.
   - **Išsisaugokite (Bookmark)** puslapyje rodomą asmeninę IP paieškos nuorodą (`https://tt.qu.lt/ip.php?h=...`), kad vėliau visada lengvai rastumėte įrenginio IP adresą.
   - Įveskite savo **Wi-Fi 1** pavadinimą (SSID) ir slaptažodį (bei, jei norite, atsarginį **Wi-Fi 2**, pvz., telefono *hotspot*), tada paspauskite **Išsaugoti Wi-Fi ir perkrauti**.
   - Palaukite kelias sekundes: jungiantis LED mirksės **žydrai**, o prisijungus – **užges**.
3. **Suporuokite 2 Zigbee mygtukus**
   - Grįžkite telefonu ar planšete į savo įprastą Wi-Fi tinklą ir atidarykite išsisaugotą **`https://tt.qu.lt/ip.php?h=...`** nuorodą (arba **`http://tabletennis.local/tennis/config`**).
   - Paspauskite **Atidaryti Zigbee poravimą (180s)** arba trumpai paspauskite **`BOOT`** mygtuką ant ESP32-C6 plokštės (LED pradės **greitai mirksėti violetine spalva**).
   - **1 žaidėjo mygtukas:** Įjunkite pirmojo Sonoff SNZB-01P poravimo režimą laikydami **mažą mygtuką šone** **5 sekundes**, kol jo lemputė pradės mirksėti. Atnaujinkite nustatymų puslapį ir paspauskite **Naudoti 1 žaidėjui**.
   - **2 žaidėjo mygtukas:** Įjunkite antrojo Sonoff SNZB-01P poravimo režimą laikydami **mažą mygtuką šone** **5 sekundes**, kol jo lemputė pradės mirksėti. Atnaujinkite nustatymų puslapį ir paspauskite **Naudoti 2 žaidėjui**.
   - *(Jei žaidėjai susimaišė, paspauskite **Sukeisti 1 ir 2 žaidėjus**.)*
4. **Žaiskite!**
   - Paspauskite **← Atidaryti švieslentę** (arba atidarykite `http://<esp32-ip>/tennis/` ar `http://tabletennis.local/tennis/` planšetėje, televizoriuje ar telefone).
   - **Vienas paspaudimas** = `+1` taškas · **Dvigubas paspaudimas** = `−1` taškas · **Ilgas palaikymas** = `Naujas žaidimas`.
   - Kalbą (**EN | LT**) galite bet kada pakeisti meniu apatiniame dešiniajame kampe arba **Nustatymai → Kalba**.
5. *(Nebūtina)* **Naudokite viešą švieslentę adresu `https://tt.qu.lt/` (Nuotolinis siuntimas)**
   - Norite atidaryti švieslentę adresu **`https://tt.qu.lt/`** vietoj vietinio ESP32 IP (pvz., iš kito tinklo ar bet kurios naršyklės)?
   - Susigalvokite unikalų slaptą `hash` (pvz., `mano-slaptas-stalas-42`).
   - ESP32-C6 puslapyje `/tennis/config` → **2. Mygtukų paspaudimų paskirtis (Išorinis URL)** pažymėkite **Išorinis siuntimas aktyvuotas**, įveskite:
     ```
     http://tt.qu.lt/payload.php?hash=JUSU_HASH
     ```
     ir paspauskite **Išsaugoti URL nustatymus**. *(Patarimas: ESP32-C6 siuntimui palaikomas ir ne HTTPS (`http://`) adresas – taip išvengiama TLS derinimo ir sutaupoma apie ~0,5 sekundės tarp mygtuko paspaudimo ir taško atsiradimo; `https://` taip pat veikia.)*
   - Atidarykite **`https://tt.qu.lt/`** → **Nustatymai → Žaidimo eigos eilė**, nustatykite **Eilės URL (Backlog URL)** į `https://tt.qu.lt/payload.php?hash=JUSU_HASH` ir pasirinkite **Tikrinimo intervalą** (pvz., `0,5 s`).

> **Reikia pakeisti Wi-Fi ar perkrauti vėliau?** Trumpai paspauskite **`RST`** perkrovimui, trumpai paspauskite **`BOOT`** Zigbee poravimo įjungimui / išjungimui (180 s), arba palaikykite **`BOOT` 3 sekundes**, kad išvalytumėte Wi-Fi ir grįžtumėte į `TableTennis-Setup` (suporuoti mygtukai išliks išsaugoti).
>
> **Zigbee mygtukas nustojo veikti po perkrovimo?** Greitas sprendimas: trumpai paspauskite **`BOOT`** mygtuką ant ESP32-C6 (LED pradės mirksėti **violetine spalva**), tada **5 sekundes** palaikykite **mažą mygtuką Sonoff mygtuko šone** – jis automatiškai persiporuos, nereikės atidaryti ar keisti jokių nustatymų.


# ESP32-C6-N16 + Sonoff SNZB-01P (Savarankiškas vietinis veikimas)

Naudokite švieslentę 100 % lokaliai **ESP32-C6-N16** (16 MB atmintis) įrenginyje su integruotu Zigbee koordinatoriumi dviem **Sonoff SNZB-01P** mygtukams – nereikia jokio išorinio serverio ar interneto.

* **Paruoštas įrašymui failas:** `backend/esp32c6/table-tennis-esp32c6-n16.bin` (apima *bootloader*, 16 MB skirsnių lentelę, Zigbee + Wi-Fi programinę įrangą ir LittleFS su visais `/tennis/` failais bei garso įrašais)
* **Išsamus įrašymo ir kompiliavimo gidas:** [backend/esp32c6/README.md](backend/esp32c6/README.md)
* **Tasmota Berry gidas (Sonoff ZBBridge Pro arba laidiniams GPIO mygtukams):** [backend/tasmota/README.md](backend/tasmota/README.md)
* **SMLIGHT SLZB-06U (`zHub` Berry webhook skriptas):** [backend/slzb/tennis_webhook.be](backend/slzb/tennis_webhook.be)

### Greita pradžia (ESP32-C6-N16 / N8)
1. **Įrašykite (paprasčiausias būdas):** Atidarykite **[https://tt.qu.lt/flash/](https://tt.qu.lt/flash/)** Chrome/Edge naršyklėje, pasirinkite **N16** arba **N8** ir **EN** arba **LT**, tada paspauskite **Connect & Flash ESP32-C6**.
   *(Arba įrašykite rankiniu būdu adresu `0x0` per [esptool-js](https://espressif.github.io/esptool-js/) arba `esptool.py`:)*
   ```bash
   esptool.py --chip esp32c6 -b 460800 write_flash --flash_mode dio --flash_size 16MB 0x0 backend/esp32c6/table-tennis-esp32c6-n16-lt.bin
   ```
2. **Pirmas paleidimas:** Prisijunkite prie atviro Wi-Fi `TableTennis-Setup` (be slaptažodžio), atidarykite `http://192.168.4.1/`, išsisaugokite rodomą IP paieškos nuorodą (`https://tt.qu.lt/ip.php?h=<hash>`), įveskite namų Wi-Fi (ir, jei norite, telefono *hotspot* kaip Wi-Fi 2) ir paspauskite **Išsaugoti Wi-Fi ir perkrauti**.
3. **Raskite ir suporuokite SNZB-01P mygtukus:** Atidarykite išsisaugotą `https://tt.qu.lt/ip.php?h=<hash>` nuorodą (arba **`http://tabletennis.local/tennis/config`** per mDNS), paspauskite **Atidaryti Zigbee poravimą (180s)** (arba trumpai paspauskite ESP32-C6 **BOOT** mygtuką), įjunkite kiekvieno SNZB-01P poravimą laikydami **mažą mygtuką šone** 5 s, kol pradės mirksėti LED, ir priskirkite **1 žaidėjui** bei **2 žaidėjui**.
4. **Žaiskite:** Atidarykite `http://<esp32-ip>/tennis/` planšetėje, televizoriuje ar telefone (`Vienas` = +1, `Dvigubas` = −1, `Laikymas` = Naujas žaidimas). Jei norite, `/tennis/config` puslapyje galite nurodyti **Išorinį URL**, kad paspaudimai būtų persiunčiami per HTTP(S) GET (`?type=1..5`, SSL sertifikatai ignoruojami, maks. 5 s limitas, be vietinės eilės). Norėdami bet kada atkurti Wi-Fi nustatymus, palaikykite ESP32-C6 **BOOT** mygtuką 3 sekundes.

### Plokštės mygtukai (`BOOT` ir `RST`)
| Mygtukas / Veiksmas | Paskirtis |
| --- | --- |
| **`BOOT` (GPIO 9) — Trumpas paspaudimas** | Įjungia arba išjungia Zigbee poravimo režimą: atidaro poravimą **180 s** (greitai mirksi violetinė LED lemputė) arba uždaro anksčiau, jei jau atidarytas. Veikia įprastu režimu (kai Wi-Fi jau sukonfigūruotas). |
| **`BOOT` (GPIO 9) — Palaikymas 3 sekundes** | Išvalo išsaugotus Wi-Fi tinklus (`Wi-Fi 1` ir `Wi-Fi 2`) ir perkrauna įrenginį į nustatymų AP režimą (`TableTennis-Setup`, `http://192.168.4.1/`). Suporuoti Zigbee mygtukai ir kiti nustatymai išlieka. |
| **`RST` — Trumpas paspaudimas** | Aparatiškai perkrauna ESP32-C6 neištrinant jokių išsaugotų nustatymų. |
| **Laikyti `BOOT` + paspausti ir atleisti `RST`** | Įjungia ROM *bootloader* (įrašymo) režimą rankiniam programinės įrangos įrašymui per USB. |

### Plokštės LED būsenos indikatoriai (GPIO 8)
| Būsena | LED elgsena |
| --- | --- |
| **Įsijungia (Booting)** | Nuolat geltona |
| **Prieigos taško režimas (Wi-Fi nustatymas)** | Lėtai mirksinti mėlyna (0,5 s) |
| **Jungiasi / persijungia prie Wi-Fi** | Mirksinti žydra (0,25 s) |
| **Zigbee poravimo režimas** | Greitai mirksinti violetinė (0,15 s) |
| **Prisijungta prie Wi-Fi ir laukia** | Išjungta |
| **Zigbee mygtuko paspaudimas** | Trumpas žalias mirktelėjimas |
| **Siunčiama išorinio URL užklausa** | Nuolat žalia kol siunčiama (maks. 5 s), tada išjungta |

### Daugiakalbiškumas (EN / LT)
- **Web švieslentės sąsaja:** Perjunkite tarp **anglų (`EN`)** ir **lietuvių (`LT`)** kalbų tiesiai iš meniu apatiniame dešiniajame kampe (`EN | LT`) arba **Nustatymai → Kalba** (išsaugoma `localStorage`).
- **Tasmota ir ESP32-C6 programinės įrangos kompiliavimas:** Nustatykite `TT_LANG=en` arba `TT_LANG=lt` faile `.env.tasmota` (arba perduokite `-- --lang=lt` komandai `npm run build:tasmota`). Tai nustato numatytąją švieslentės kalbą ir sugeneruoja `backend/esp32c6/main/tt_lang_config.h`, kad ESP32-C6 `/tennis/config` HTML būtų sukompiliuotas ta kalba.

### Programinės įrangos kompiliavimas lokaliai (Docker – rekomenduojama)
Reikia tik **Node.js** ir **Docker** (lokalaus ESP-IDF diegti nereikia):

```bash
# 0. (Nebūtina) Pasirinkite kalbą ir flash atminties dydį faile .env.tasmota:
#    TT_LANG=lt   (arba TT_LANG=en)
#    TT_FLASH=n16 (16 MB, arba TT_FLASH=n8 8 MB ESP32-C6-N8 plokštei)

# 1. Sugeneruokite /tennis/ web rinkinį (HTML, JS, šriftai, scores.mp3, scores_lt.mp3)
#    (Galima perrašyti ir per CLI: npm run build:tasmota -- --lang=lt --flash=n8)
npm install
npm run build:tasmota

# 2. Nukopijuokite suspaustą web rinkinį į ESP32 LittleFS aplanką
rm -rf backend/esp32c6/web && cp -r dist-tasmota/gz backend/esp32c6/web

# 3. Sukompiliuokite ESP32-C6 programinę įrangą + LittleFS atvaizdą ir sujunkite į vieną .bin
#    (Naudokite --flash_size 8MB jei TT_FLASH=n8; 16MB jei TT_FLASH=n16)
docker run --rm -v "$(pwd)/backend/esp32c6:/project" -w /project espressif/idf:v5.4 bash -c \
  "idf.py set-target esp32c6 && idf.py build && cd build && esptool.py --chip esp32c6 merge_bin -o ../table-tennis-esp32c6-n16.bin --flash_mode dio --flash_size 16MB @flash_args"
```

*(Vėlesniuose kompiliavimuose galite praleisti `idf.py set-target esp32c6 &&`, kad procesas būtų žymiai greitesnis.)*

Sukompiliuotas vieno failo atvaizdas įrašomas į `backend/esp32c6/table-tennis-esp32c6-n16.bin`.

# Nuotolinis įvykių apdorojimas (Web švieslentė)

Web švieslentė gali gauti mygtukų paspaudimus (taškas, atšaukimas, naujas žaidimas) iš bet kurio siuntėjo (Home Assistant, ESP32-C6 **Išorinio URL**, Tasmota, skriptų ir kt.) per nedidelį PHP įvykių apdorojimo skriptą. Siuntėjas iškviečia adresą su įvykio tipu, o švieslentė periodiškai nuskaito ir pritaiko naujus įvykius.

```
Mygtukas / Home Assistant / ESP32 --GET payload.php?type=N&hash=H-->  įvykių serveris  <--tikrina payload.php?hash=H--  Švieslentė (Nustatymai → Eilės URL)
```

**Įvykių tipai:** `1` 1 žaidėjas +1, `2` 2 žaidėjas +1, `3` 1 žaidėjas −1, `4` 2 žaidėjas −1, `5` Naujas žaidimas.

### A variantas: naudoti paruoštą serverį `https://tt.qu.lt` (be diegimo)

1. **Susigalvokite unikalų `hash`** (1–64 simboliai iš `A-Z a-z 0-9 _ -`), pvz., sugeneruokite su `openssl rand -hex 8`. Naudokite ilgą atsitiktinę reikšmę: kiekvienas, žinantis šį `hash`, gali siųsti arba nuskaityti jūsų eilės įvykius. Nenaudokite pavyzdinio `hash`.
2. **Švieslentė:** atidarykite švieslentę → **Nustatymai → Žaidimo eigos eilė** ir nustatykite **Eilės URL (Backlog URL)**:
   ```
   https://tt.qu.lt/payload.php?hash=JUSU_HASH
   ```
   ir pasirinkite **Tikrinimo intervalą** (0,5 / 1 / 1,5 s).
3. **Siuntėjas:** nustatykite, kad mygtukai kviestų (HTTP GET):
   ```
   https://tt.qu.lt/payload.php?type=1&hash=JUSU_HASH   # 1 žaidėjas pelnė tašką
   https://tt.qu.lt/payload.php?type=2&hash=JUSU_HASH   # 2 žaidėjas pelnė tašką
   https://tt.qu.lt/payload.php?type=3&hash=JUSU_HASH   # 1 žaidėjas −1
   https://tt.qu.lt/payload.php?type=4&hash=JUSU_HASH   # 2 žaidėjas −1
   https://tt.qu.lt/payload.php?type=5&hash=JUSU_HASH   # Naujas žaidimas
   ```
   - **ESP32-C6:** puslapyje `http://<esp32-ip>/tennis/config` įveskite **Išorinį URL** `http://tt.qu.lt/payload.php?hash=JUSU_HASH` (arba `https://...`); įrenginys pats pridės `&type=1..5`. Naudojant ne HTTPS (`http://`) išvengiama TLS derinimo ESP32-C6 pusėje ir sutaupoma apie ~0,5 s tarp paspaudimo ir įvykio pristatymo.
   - **Home Assistant:**
     ```yaml
     shell_command:
       player_1_scored: 'curl -k "https://tt.qu.lt/payload.php?type=1&hash=JUSU_HASH"'
       player_2_scored: 'curl -k "https://tt.qu.lt/payload.php?type=2&hash=JUSU_HASH"'
       player_1_decrease: 'curl -k "https://tt.qu.lt/payload.php?type=3&hash=JUSU_HASH"'
       player_2_decrease: 'curl -k "https://tt.qu.lt/payload.php?type=4&hash=JUSU_HASH"'
       restart_game: 'curl -k "https://tt.qu.lt/payload.php?type=5&hash=JUSU_HASH"'
     ```
4. **Testavimas:** paleiskite `curl "https://tt.qu.lt/payload.php?type=1&hash=JUSU_HASH"` – švieslentė turėtų pridėti tašką 1 žaidėjui.

> Įvykiai nuskaitomi vieną kartą: atidarius `payload.php?hash=...` grąžinami sukaupti įvykiai ir eilė išvaloma, todėl vienam `hash` naudokite tik vieną švieslentę.

### B variantas: paleisti savo įvykių serverį (vienas `dist/` aplankas)

1. Paleiskite `npm install && npm run build`. Tai sukompiliuos web programą į `dist/` ir automatiškai sukurs `dist/payload.php` bei `dist/ip.php` įėjimo failus, kurie krauna `../backend/php/` – nereikia nieko kopijuoti rankiniu būdu, o `backend/php/backends/settings/` bei `storage/` saugiai lieka **už web root ribų**.
2. Nukreipkite PHP 8+ web serverį (`root` Nginx arba `DocumentRoot` Apache) tiesiai į `dist/` (rekomenduojamas HTTPS). Nginx pavyzdys:
   ```nginx
   server {
       listen 443 ssl;
       server_name jusu-domenas.lt;
       root /kelias/iki/table-tennis-scoreboard/dist;
       index index.html index.php;

       location / {
           try_files $uri $uri/ =404;
       }

       location ~ \.php$ {
           try_files $uri =404;
           fastcgi_pass unix:/run/php/php8.3-fpm.sock;
           fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
           include fastcgi_params;
       }
   }
   ```
3. **Duomenų saugojimas** (žr. `backend/php/backends/settings/db_config.php`; slaptažodžių jame nerašykite):
   - **JSON failai (numatytasis):** veikia iš karto be konfigūracijos. Suteikite web serveriui rašymo teises į `backend/php/backends/storage/`.
   - **MySQL:** sukurkite `tt` duomenų bazę ir lenteles su `mysql -u USER -p < backend/php/backends/doc/schema.sql`, nukopijuokite `backend/php/backends/settings/db_config.local.example.php` į `db_config.local.php` (ignoruojamas git) ir įrašykite prisijungimo duomenis (arba naudokite `TT_DB_*` aplinkos kintamuosius).
4. Naudokite `https://jusu-domenas/payload.php?hash=JUSU_HASH` kaip **Eilės URL** ir kaip siuntėjo URL, lygiai taip pat kaip A variante.
5. *(Nebūtina)* Nustatykite ESP32-C6 **IP pranešimo URL** į `https://jusu-domenas/ip.php?h={hash}&ip={ip}`, kad IP paieškos puslapis veiktų jūsų serveryje.
6. *(Nebūtina, kompiliuojant)* Kompiliuojant web programą nustatykite `PUBLIC_BACKLOG_URL`, kad eilės URL būtų užpildytas automatiškai.

Išsami API ir serverio informacija: [backend/php/README.md](backend/php/README.md).

# SMLIGHT SLZB-06U (Savarankiškas `zHub` režimas + Berry skriptas)

Jei naudojate **SMLIGHT SLZB-06U** su **SLZB-OS**, galite suporuoti du **Sonoff SNZB-01P** mygtukus tiesiai koordinatoriuje ir persiųsti paspaudimus į įvykių serverį – be Home Assistant ar Zigbee2MQTT.

* **Skriptas:** [backend/slzb/tennis_webhook.be](backend/slzb/tennis_webhook.be)

### Nustatymas
1. SLZB-OS web sąsajoje perjunkite koordinatorių į **Zigbee Hub (`zHub`)** režimą.
2. **Zigbee Hub** skyriuje suporuokite abu **Sonoff SNZB-01P** mygtukus ir pavadinkite juos `Player1` bei `Player2` (arba atnaujinkite `P1_NAME` / `P2_NAME` skripte).
3. SLZB-OS atidarykite **Scripts**, įklijuokite [backend/slzb/tennis_webhook.be](backend/slzb/tennis_webhook.be), nustatykite `TARGET_URL` į savo įvykių serverio adresą (pvz., `https://tt.qu.lt/payload.php?hash=JUSU_HASH` – jei naudojate `?hash=...`, 34 eilutėje pakeiskite `?type=` į `&type=`), išsaugokite ir įjunkite automatinį paleidimą.
4. Mygtukų veiksmai siunčiami per HTTP(S) GET (`single` → `+1`, `double` → `−1`, `long`/`hold` → `Naujas žaidimas`).

*(Pastaba: naujesnėje SLZB-OS v3.3.5+ versijoje `HTTP.open(url, "get", 256, false)` priima ir 4-ąjį srauto režimo parametrą; senesnėse versijose naudojama 3 argumentų forma `HTTP.open(url, "get", 256)` kaip skripte.)*

# Stalo teniso švieslentė

Tai [Stalo teniso švieslentės](https://tt.qu.lt/), pasiekiamos adresu **https://tt.qu.lt/**, išeities kodas. Projektas sukurtas naudojant [Astro](https://astro.build/), [SolidJS](https://www.solidjs.com/) būsenos valdymui ir žaidimo logikai bei [Tailwind](https://tailwindcss.com/) stiliams. Išeities kodas: [remdex/table-tennis-scoreboard](https://github.com/remdex/table-tennis-scoreboard).

[Išbandykite gyvai](https://tt.qu.lt/) arba [paskaitykite apie funkcionalumą](https://tt.qu.lt/help).

## Padėkos

Projektą prižiūri [Remigijus Kiminas](https://github.com/remdex). Sukurta pagal originalią [Rick Henry](https://github.com/rickh94) [Table Tennis Scoreboard](https://github.com/rickh94/table-tennis-scoreboard) švieslentę pagal [MIT licenciją](LICENSE).
