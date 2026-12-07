import ZHB
import HTTP
import SLZB

var TARGET_URL = "http://tt.qu.lt/payload.php"
var P1_NAME = "Player1"
var P2_NAME = "Player2"

ZHB.waitForStart(0xff)

def on_action(action, dev)
    var name = dev.getName()
    var ev_type = 0

    if name == P1_NAME
        if action == "single"
            ev_type = 1
        elif action == "double"
            ev_type = 3
        elif action == "long" || action == "hold"
            ev_type = 5
        end
    elif name == P2_NAME
        if action == "single"
            ev_type = 2
        elif action == "double"
            ev_type = 4
        elif action == "long" || action == "hold"
            ev_type = 5
        end
    end

    if ev_type > 0
        var url = TARGET_URL .. "?type=" .. str(ev_type)
        if HTTP.open(url, "get", 256)
            var code = HTTP.perform()
            HTTP.close()
            SLZB.log("Sent " .. url .. " -> HTTP " .. str(code))
        else
            SLZB.log("Failed to open HTTP client for " .. url)
        end
    end
end

ZHB.on_action(on_action)
SLZB.log("Table Tennis webhook script started")
