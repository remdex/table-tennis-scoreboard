# Tasmota Berry script for ESP32-C6 Table Tennis Scoreboard
#
# 1. Build the static files on your PC:
#      npm run build:tasmota           (1.2 MB raw / 899 KB gz, includes scores.mp3)
#      npm run build:tasmota:nosound   (451 KB raw / 123 KB gz)
# 2. Upload the files from dist-tasmota/raw/ (or dist-tasmota/gz/ if use_gzip = true)
#    plus this autoexec.be to Tasmota LittleFS (Consoles -> Manage File system).
# 3. Reboot Tasmota and open:
#      http://<esp32-ip>/tennis/         -> Scoreboard
#      http://<esp32-ip>/tennis/config   -> Configure Player 1 / Player 2 buttons
# 4. Backlog URL is preconfigured to /tennis/events in Tasmota builds.
#
# Console commands:
#   TTButtons               -> Show current button assignment & last pressed button
#   TTSwapButtons           -> Swap Player 1 and Player 2 buttons
#   TTSetP1 <button_id>     -> Assign button to Player 1 (e.g. Button1 or 0x1234)
#   TTSetP2 <button_id>     -> Assign button to Player 2 (e.g. Button2 or 0x5678)

import webserver
import json
import string

class TableTennis
  var events
  var seq
  var use_gzip
  var include_sound
  var config_file
  var p1_button
  var p2_button
  var last_button

  def init()
    self.events = []
    self.seq = 0
    # Set to false when uploading files from dist-tasmota/raw/
    # Set to true only if your Tasmota build supports sending Content-Encoding: gzip
    self.use_gzip = false
    # Serve /tennis/sound/scores.mp3 by default
    self.include_sound = true

    self.config_file = "tt_config.json"
    # Default button mapping (supports GPIO "Button1"/"Button2" or Zigbee device IDs like "0x1234")
    self.p1_button = "Button1"
    self.p2_button = "Button2"
    self.last_button = ""

    self.load_config()
    self.register_routes()
    self.register_buttons()
    self.register_commands()
  end

  def load_config()
    var f = open(self.config_file, "r")
    if f == nil
      return
    end
    var raw = f.read()
    f.close()
    var cfg = json.load(raw)
    if type(cfg) == 'instance'
      if cfg.contains('p1_button') && cfg['p1_button'] != nil && cfg['p1_button'] != ""
        self.p1_button = str(cfg['p1_button'])
      end
      if cfg.contains('p2_button') && cfg['p2_button'] != nil && cfg['p2_button'] != ""
        self.p2_button = str(cfg['p2_button'])
      end
    end
  end

  def save_config()
    var cfg = {
      'p1_button': self.p1_button,
      'p2_button': self.p2_button
    }
    var f = open(self.config_file, "w")
    if f != nil
      f.write(json.dump(cfg))
      f.close()
    end
  end

  def swap_buttons()
    var tmp = self.p1_button
    self.p1_button = self.p2_button
    self.p2_button = tmp
    self.save_config()
  end

  def push_event(ev_type)
    # Strictly increasing timestamp even without internet/NTP sync.
    # Uses real clock when NTP-synced, or uptime millis when offline.
    self.seq += 1
    var now = tasmota.rtc()['local']
    var ts = ""
    if now != nil && now > 1000000000
      ts = string.format("%s.%06d", tasmota.strftime("%Y-%m-%d %H:%M:%S", now), self.seq % 1000000)
    else
      ts = string.format("0000-%012d.%06d", tasmota.millis(), self.seq % 1000000)
    end

    # Event type 5 (RestartGame) clears queued events
    if ev_type == 5
      self.events = [{'type': ev_type, 'timestamp': ts}]
    else
      self.events.push({'type': ev_type, 'timestamp': ts})
    end
  end

  def handle_button_action(button_id, action)
    self.last_button = button_id
    if button_id == self.p1_button
      if action == "SINGLE"
        self.push_event(1)
      elif action == "DOUBLE"
        self.push_event(3)
      elif action == "HOLD"
        self.push_event(5)
      end
    elif button_id == self.p2_button
      if action == "SINGLE"
        self.push_event(2)
      elif action == "DOUBLE"
        self.push_event(4)
      elif action == "HOLD"
        self.push_event(5)
      end
    end
  end

  def handle_zigbee(value)
    if type(value) != 'instance'
      return
    end
    for dev_key : value.keys()
      var data = value[dev_key]
      if type(data) == 'instance' && data.contains('Power')
        var dev_id = data.contains('Device') ? str(data['Device']) : str(dev_key)
        var pwr = data['Power']
        # Sonoff SNZB-01P mapping: Power 2 = Single, 1 = Double, 0 = Hold
        if pwr == 2
          self.handle_button_action(dev_id, "SINGLE")
        elif pwr == 1
          self.handle_button_action(dev_id, "DOUBLE")
        elif pwr == 0
          self.handle_button_action(dev_id, "HOLD")
        end
      end
    end
  end

  def serve_file(filename, content_type, allow_gzip)
    var actual_file = (self.use_gzip && allow_gzip) ? (filename + ".gz") : filename
    var f = open(actual_file, "rb")
    if f == nil
      webserver.content_open(404, "text/plain")
      webserver.content_send("File not found: " + actual_file)
      webserver.content_stop()
      return
    end

    webserver.content_open(200, content_type)
    var chunk = f.readbytes(2048)
    while size(chunk) > 0
      webserver.content_send(chunk.asstring())
      chunk = f.readbytes(2048)
    end
    f.close()
    webserver.content_stop()
  end

  def handle_events()
    var payload = json.dump(self.events)
    self.events = []
    webserver.content_open(200, "application/json")
    webserver.content_send(payload)
    webserver.content_stop()
  end

  def handle_config()
    var notice = ""
    if webserver.has_arg("swap")
      self.swap_buttons()
      notice = "Swapped Player 1 and Player 2 buttons."
    elif webserver.has_arg("p1") || webserver.has_arg("p2")
      var new_p1 = webserver.has_arg("p1") ? webserver.arg("p1") : self.p1_button
      var new_p2 = webserver.has_arg("p2") ? webserver.arg("p2") : self.p2_button
      if new_p1 != ""
        self.p1_button = new_p1
      end
      if new_p2 != ""
        self.p2_button = new_p2
      end
      self.save_config()
      notice = "Saved button configuration."
    end

    var last_info = (self.last_button != "") ? self.last_button : "None yet (press a button and refresh)"
    var html = "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Tennis Button Config</title>"
    html += "<style>body{font-family:sans-serif;max-width:480px;margin:24px auto;padding:0 16px;background:#1f2937;color:#fff}input,button{width:100%;padding:10px;margin:6px 0 14px;font-size:16px;box-sizing:border-box}button{cursor:pointer;font-weight:bold}.row{display:flex;gap:8px}.note{background:#065f46;padding:10px;margin-bottom:14px}.box{background:#374151;padding:14px;margin-bottom:14px}a{color:#93c5fd}</style></head><body>"
    html += "<h2>Table Tennis Button Config</h2>"
    if notice != ""
      html += "<div class='note'>" + notice + "</div>"
    end
    html += "<div class='box'><strong>Last pressed button:</strong> <code>" + last_info + "</code>"
    if self.last_button != ""
      html += "<div class='row'>"
      html += "<form method='get' action='/tennis/config' style='flex:1'><input type='hidden' name='p1' value='" + self.last_button + "'><button type='submit'>Use as Player 1</button></form>"
      html += "<form method='get' action='/tennis/config' style='flex:1'><input type='hidden' name='p2' value='" + self.last_button + "'><button type='submit'>Use as Player 2</button></form>"
      html += "</div>"
    end
    html += "</div>"
    html += "<form method='get' action='/tennis/config' class='box'>"
    html += "<label>Player 1 Button ID (e.g. Button1 or 0x1234)</label><input type='text' name='p1' value='" + self.p1_button + "'>"
    html += "<label>Player 2 Button ID (e.g. Button2 or 0x5678)</label><input type='text' name='p2' value='" + self.p2_button + "'>"
    html += "<button type='submit'>Save Buttons</button></form>"
    html += "<form method='get' action='/tennis/config'><input type='hidden' name='swap' value='1'><button type='submit'>Swap Player 1 &amp; Player 2</button></form>"
    html += "<p><a href='/tennis/'>&larr; Back to Scoreboard</a></p></body></html>"

    webserver.content_open(200, "text/html")
    webserver.content_send(html)
    webserver.content_stop()
  end

  def register_routes()
    webserver.on("/tennis",                         / -> self.serve_file("index.html",        "text/html",              true))
    webserver.on("/tennis/",                        / -> self.serve_file("index.html",        "text/html",              true))
    webserver.on("/tennis/_astro/Game.js",          / -> self.serve_file("Game.js",           "application/javascript", true))
    webserver.on("/tennis/_astro/store.js",         / -> self.serve_file("store.js",          "application/javascript", true))
    webserver.on("/tennis/_astro/client.js",        / -> self.serve_file("client.js",         "application/javascript", true))
    webserver.on("/tennis/fonts/seven-segment.ttf", / -> self.serve_file("seven-segment.ttf", "font/ttf",               true))
    webserver.on("/tennis/fonts/sports-world.ttf",  / -> self.serve_file("sports-world.ttf",  "font/ttf",               true))

    if self.include_sound
      webserver.on("/tennis/sound/scores.mp3",      / -> self.serve_file("scores.mp3",        "audio/mpeg",             false))
    end

    webserver.on("/tennis/events",                  / -> self.handle_events())
    webserver.on("/tennis/config",                  / -> self.handle_config())
  end

  def register_buttons()
    # Event types:
    #   1 = Player 1 +1   (SINGLE)
    #   2 = Player 2 +1   (SINGLE)
    #   3 = Player 1 -1   (DOUBLE)
    #   4 = Player 2 -1   (DOUBLE)
    #   5 = New / Restart (HOLD)
    #
    # GPIO buttons (enable SetOption73 1 to decouple buttons from relays):
    tasmota.add_rule("Button1#Action", / val -> self.handle_button_action("Button1", str(val)))
    tasmota.add_rule("Button2#Action", / val -> self.handle_button_action("Button2", str(val)))

    # Zigbee buttons (e.g. Sonoff SNZB-01P):
    tasmota.add_rule("ZbReceived", / val -> self.handle_zigbee(val))
  end

  def register_commands()
    tasmota.add_cmd("TTButtons", def ()
      tasmota.resp_cmnd(json.dump({
        'p1_button': self.p1_button,
        'p2_button': self.p2_button,
        'last_button': self.last_button
      }))
    end)

    tasmota.add_cmd("TTSwapButtons", def ()
      self.swap_buttons()
      tasmota.resp_cmnd(json.dump({
        'p1_button': self.p1_button,
        'p2_button': self.p2_button
      }))
    end)

    tasmota.add_cmd("TTSetP1", def (cmd, idx, payload)
      if payload != ""
        self.p1_button = payload
        self.save_config()
      end
      tasmota.resp_cmnd(json.dump({'p1_button': self.p1_button, 'p2_button': self.p2_button}))
    end)

    tasmota.add_cmd("TTSetP2", def (cmd, idx, payload)
      if payload != ""
        self.p2_button = payload
        self.save_config()
      end
      tasmota.resp_cmnd(json.dump({'p1_button': self.p1_button, 'p2_button': self.p2_button}))
    end)
  end
end

var tt = TableTennis()
