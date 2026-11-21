import QtQuick
import Quickshell
import Quickshell.Io
import "Guides.js" as Guides

// Watches USB for devices that need software and announces them. The bar
// widget reads `snapshot` and `pending` from here and asks it to install, open an
// app or open a link.
//
// Nothing here runs with more rights than the logged-in user. Installing opens
// a visible terminal that runs Omarchy's own omarchy-pkg-add with packages from
// one of the guides' options, and only after the user says yes in it.
Item {
  id: root

  property var shell: null

  readonly property string pluginId: "io.github.avillagran.device-guide"
  readonly property string scanScript: decodeURIComponent(String(Qt.resolvedUrl("bin/device-scan")).replace(/^file:\/\//, ""))

  property var snapshot: Guides.emptyState()
  readonly property var pending: Guides.pendingDevices(snapshot)
  property bool scanned: false
  property bool scanAgain: false

  // Keys seen by the last scan, and when each pending key was last announced.
  property var lastKeys: ({})
  property var announcedAt: ({})

  // A loose cable reconnects a device several times in a row; announce it once
  // a minute at most.
  readonly property int replugMs: 60000

  function refresh() {
    if (scanProc.running) {
      scanAgain = true
      return
    }
    scanProc.running = true
  }

  function applyScan(text) {
    var next = Guides.parseScan(text)
    var keys = ({})
    for (var i = 0; i < next.devices.length; i++) keys[next.devices[i].key] = true

    var now = Date.now()
    var announced = ({})
    for (var k in announcedAt) announced[k] = announcedAt[k]
    var list = Guides.pendingDevices(next)
    for (var j = 0; j < list.length; j++) {
      var device = list[j]
      // At the first scan every pending device is new: that is the login
      // announcement. After it, only a device that was not there before.
      var plugged = !scanned || !lastKeys[device.key]
      var recent = announced[device.key] && now - announced[device.key] < replugMs
      if (plugged && !recent && device.key.indexOf("platform:") !== 0) {
        announce(device)
        announced[device.key] = now
      }
    }

    announcedAt = announced
    lastKeys = keys
    snapshot = next
    scanned = true
  }

  function announce(device) {
    Quickshell.execDetached([
      "omarchy-notification-send",
      "--app-name", "Device Guide",
      "-g", Guides.glyphFor(device.roles),
      Guides.notificationFor(device),
      "Click for a guide to what it needs.",
      "--exec", "omarchy-shell", "shell", "summon", root.pluginId
    ])
  }

  // Installs one option's packages. The list must be exactly an option from the
  // guides, so nothing but those names ever reaches the package helper.
  function install(guideKey, optionIndex) {
    var g = Guides.guide(guideKey)
    if (!g || !g.options || optionIndex < 0 || optionIndex >= g.options.length) return false
    var pkgs = g.options[optionIndex].packages || []
    if (pkgs.length === 0) return false
    for (var i = 0; i < pkgs.length; i++) {
      if (!Guides.validPackage(pkgs[i])) return false
    }
    Quickshell.execDetached([
      "xdg-terminal-exec", "--app-id=org.omarchy.terminal", "--title=Device Guide",
      "-e", "bash", "-c", root.installScript, "device-guide"
    ].concat(pkgs))
    return true
  }

  // Runs in the terminal with the packages as its arguments, never spliced
  // into the script text.
  readonly property string installScript: [
    "printf '\\nDevice Guide will install these packages from the official Arch repositories:\\n\\n'",
    "printf '  %s\\n' \"$@\"",
    "printf '\\nOmarchy asks for your password before it installs anything.\\n\\n'",
    "read -r -p 'Install them? [y/N] ' answer",
    "if [[ $answer == [yY]* ]]; then",
    "  if omarchy-pkg-add \"$@\"; then",
    "    printf '\\nInstalled. Back in Device Guide, follow the next step.\\n'",
    "  else",
    "    printf '\\nThe packages did not install.\\n'",
    "  fi",
    "else",
    "  printf '\\nNothing was installed.\\n'",
    "fi",
    "read -r -p 'Press Enter to close. ' _"
  ].join("\n")

  function appAvailable(appKey) {
    var app = Guides.APPS[appKey]
    return !!app && !!snapshot.packages[app.pkg]
  }

  function openApp(appKey) {
    if (!appAvailable(appKey)) return false
    Quickshell.execDetached(["uwsm-app", "--", Guides.APPS[appKey].command])
    return true
  }

  function openUrl(url) {
    if (!Guides.safeUrl(url)) return false
    Qt.openUrlExternally(url)
    return true
  }

  Component.onCompleted: refresh()

  Process {
    id: scanProc
    command: ["timeout", "-k", "2", "10", "bash", root.scanScript].concat(Guides.allPackages())
    stdout: StdioCollector {
      id: scanOutput
    }
    onExited: function(exitCode) {
      if (exitCode === 0) root.applyScan(scanOutput.text)
      if (root.scanAgain) {
        root.scanAgain = false
        Qt.callLater(root.refresh)
      }
    }
  }

  // udev reports every USB add and remove; the content of its lines does not
  // matter, only that something changed. Chunks are passed on as they arrive
  // and dropped, so nothing accumulates.
  Process {
    id: monitorProc
    command: ["udevadm", "monitor", "--udev", "--subsystem-match=usb"]
    running: true
    stdout: SplitParser {
      splitMarker: ""
      onRead: settleTimer.restart()
    }
    onExited: restartTimer.restart()
  }

  // Interface drivers bind after the device does, some only once udev has
  // loaded their module: give them a moment before reading what bound.
  Timer {
    id: settleTimer
    interval: 3000
    onTriggered: root.refresh()
  }

  Timer {
    id: restartTimer
    interval: 30000
    onTriggered: monitorProc.running = true
  }
}
