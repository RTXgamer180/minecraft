const CONFIG_URL = "config.txt";
let serverIP = "";


async function loadConfig() {
  const address = document.getElementById("serverAddress");

  try {
    const response = await fetch("./config.txt?v=" + Date.now(), {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("HTTP " + response.status);
    }

    const configText = await response.text();

    const line = configText
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .find(line => /^\s*ServerIP\s*=/i.test(line));

    serverIP = line
      ? line.substring(line.indexOf("=") + 1).trim()
      : "";

    if (!serverIP) {
      throw new Error("ServerIP missing in config.txt");
    }

    address.textContent = serverIP;

    await refreshStatus();

  } catch (error) {
    console.error("GodlySMP config error:", error);

    address.textContent = "CONFIG ERROR";
    setOffline(error.message);
  }
}


function setOffline(message) {
  const state = document.getElementById("serverState");
  state.textContent = "UNKNOWN";
  state.className = "state offline";
  document.getElementById("statusDetail").textContent = message;
  document.getElementById("playerCount").innerHTML = "— <em>/ —</em>";
  document.getElementById("serverVersion").textContent = "—";
  document.getElementById("playerNames").textContent = "No player data available.";
}

async function refreshStatus() {
  if (!serverIP) return;
  const state = document.getElementById("serverState");
  state.textContent = "CHECKING...";
  state.className = "state";
  try {
    // Public status endpoint for Minecraft Java servers. No private server plugin is required.
    const response = await fetch("https://api.mcsrvstat.us/3/" + encodeURIComponent(serverIP));
    if (!response.ok) throw new Error("Status service unavailable");
    const data = await response.json();
    if (data.online) {
      state.textContent = "ONLINE";
      state.className = "state online";
      document.getElementById("statusDetail").textContent = "The server is responding";
      const online = data.players?.online ?? 0;
      const max = data.players?.max ?? "?";
      document.getElementById("playerCount").innerHTML = `${online} <em>/ ${max}</em>`;
      document.getElementById("serverVersion").textContent = data.version || "Unknown";
      const names = data.players?.list || [];
      document.getElementById("playerNames").textContent = names.length ? names.join(" · ") : (online ? "Player names are hidden by the server." : "Nobody online right now.");
    } else {
      state.textContent = "OFFLINE";
      state.className = "state offline";
      document.getElementById("statusDetail").textContent = "The server did not respond";
      document.getElementById("playerCount").innerHTML = "0 <em>/ —</em>";
      document.getElementById("serverVersion").textContent = "—";
      document.getElementById("playerNames").textContent = "No players online.";
    }
    document.getElementById("lastUpdated").textContent = "Last checked: " + new Date().toLocaleTimeString();
  } catch (error) {
    setOffline("Could not reach the status service right now");
    document.getElementById("lastUpdated").textContent = "Status check failed · try again";
  }
}

document.getElementById("refreshButton").addEventListener("click", refreshStatus);
document.getElementById("copyButton").addEventListener("click", async () => {
  const message = document.getElementById("copyMessage");
  if (!serverIP) { message.textContent = "Set ServerIP in config.txt first."; return; }
  try {
    await navigator.clipboard.writeText(serverIP);
    message.textContent = "Copied! Paste it into Minecraft.";
  } catch {
    message.textContent = "Copy unavailable — select the address above.";
  }
});
loadConfig();
setInterval(refreshStatus, 60000);
