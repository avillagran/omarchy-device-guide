.pragma library

// The guides, and the pure logic that matches a connected device to one and
// decides whether it still needs something. No I/O happens here, so the tests
// can load this file in Node.
//
// An option either lists packages from the official Arch repositories, which
// the panel can install in a terminal, or points at a page: the AUR package or
// the maker's download site. AUR builds and vendor installers are never run by
// the plugin; the user follows the link and decides.

var LINK_HOSTS = [
  "aur.archlinux.org",
  "wiki.archlinux.org",
  "linux-hardware.org",
  "epson.com",
  "support.hp.com",
  "support.brother.com",
  "www.canon.com",
  "www.synaptics.com"
]

// Apps a guide may open once its software is in place: the command, and the
// package that provides it.
var APPS = {
  "print-settings": { label: "Open Print Settings", command: "system-config-printer", pkg: "system-config-printer" },
  "document-scanner": { label: "Open Document Scanner", command: "simple-scan", pkg: "simple-scan" },
  "files": { label: "Open Files", command: "nautilus", pkg: "nautilus" }
}

function aur(name) {
  return "https://aur.archlinux.org/packages/" + name
}

var PRINTER_QUEUE_STEP = "Open Print Settings, choose Add, pick the printer, and select its driver (the one you just installed, or the closest model in the same series)."

var GUIDES = {
  "printer": {
    title: "Printer",
    summary: "Most USB printers work with the open source Gutenprint and Foomatic drivers from the Arch repositories.",
    steps: [
      "Install the drivers below.",
      PRINTER_QUEUE_STEP,
      "Print from any app."
    ],
    options: [
      { label: "Gutenprint and Foomatic", source: "Arch repositories", packages: ["gutenprint", "foomatic-db"] }
    ],
    check: ["cups-queue"],
    app: "print-settings",
    url: "https://wiki.archlinux.org/title/CUPS"
  },
  "printer.ipp": {
    title: "Driverless printer",
    summary: "This printer speaks IPP over USB, so it prints without a driver once ipp-usb is installed. If it also scans, sane-airscan and Document Scanner use the same connection.",
    steps: [
      "Install ipp-usb, with scanning if the printer scans.",
      "Unplug the printer and plug it back in.",
      "It appears in the print dialog of every app; Print Settings can make it the default."
    ],
    options: [
      { label: "ipp-usb", source: "Arch repositories", packages: ["ipp-usb"] },
      { label: "ipp-usb with sane-airscan and Document Scanner", source: "Arch repositories", packages: ["ipp-usb", "sane-airscan", "simple-scan"] }
    ],
    app: "print-settings",
    url: "https://wiki.archlinux.org/title/CUPS"
  },
  "printer.04b8": {
    title: "Epson printer",
    summary: "Epson publishes its own open source driver, ESC/P-R. It is not in the Arch repositories: it comes from the AUR or from Epson's download site. Gutenprint, from the repositories, covers many older models too.",
    steps: [
      "Pick a driver: Gutenprint installs here; ESC/P-R (or ESC/P-R 2 for models from about 2019 on, such as EcoTank ET- and WorkForce WF-) opens its AUR page.",
      PRINTER_QUEUE_STEP,
      "Print from any app."
    ],
    options: [
      { label: "Gutenprint", source: "Arch repositories", packages: ["gutenprint"] },
      { label: "Epson ESC/P-R driver", source: "AUR", link: aur("epson-inkjet-printer-escpr") },
      { label: "Epson ESC/P-R 2 driver, for models from 2019 on", source: "AUR", link: aur("epson-inkjet-printer-escpr2") },
      { label: "Epson's driver download", source: "epson.com", link: "https://epson.com/Support/wa00821" }
    ],
    check: ["cups-queue"],
    app: "print-settings",
    url: "https://wiki.archlinux.org/title/CUPS/Printer-specific_problems#Epson"
  },
  "printer.03f0": {
    title: "HP printer",
    summary: "HPLIP, HP's own open source driver, is in the Arch repositories. Add SANE and Document Scanner for a printer that scans.",
    steps: [
      "Install HPLIP, with scanning if the printer scans.",
      PRINTER_QUEUE_STEP,
      "Print from any app."
    ],
    options: [
      { label: "HPLIP", source: "Arch repositories", packages: ["hplip"] },
      { label: "HPLIP with SANE and Document Scanner", source: "Arch repositories", packages: ["hplip", "sane", "simple-scan"] },
      { label: "HP's driver download", source: "support.hp.com", link: "https://support.hp.com/drivers" }
    ],
    check: ["cups-queue"],
    app: "print-settings",
    url: "https://wiki.archlinux.org/title/CUPS/Printer-specific_problems#HP"
  },
  "printer.04f9": {
    title: "Brother printer",
    summary: "Brother laser printers work with brlaser, from the AUR. Gutenprint and Foomatic, from the repositories, cover many other models.",
    steps: [
      "Pick a driver: Gutenprint and Foomatic install here; brlaser opens its AUR page.",
      PRINTER_QUEUE_STEP,
      "Print from any app."
    ],
    options: [
      { label: "Gutenprint and Foomatic", source: "Arch repositories", packages: ["gutenprint", "foomatic-db"] },
      { label: "brlaser, for laser printers", source: "AUR", link: aur("brlaser") },
      { label: "Brother's driver download", source: "support.brother.com", link: "https://support.brother.com/g/s/id/linux/en/" }
    ],
    check: ["cups-queue"],
    app: "print-settings",
    url: "https://wiki.archlinux.org/title/CUPS/Printer-specific_problems#Brother"
  },
  "printer.04a9": {
    title: "Canon printer",
    summary: "Canon PIXMA printers use Canon's cnijfilter2 driver, from the AUR (x86_64 only). Gutenprint, from the repositories, covers many models too.",
    steps: [
      "Pick a driver: Gutenprint installs here; cnijfilter2 opens its AUR page.",
      PRINTER_QUEUE_STEP,
      "Print from any app."
    ],
    options: [
      { label: "Gutenprint", source: "Arch repositories", packages: ["gutenprint"] },
      { label: "Canon cnijfilter2, x86_64 only", source: "AUR", link: aur("cnijfilter2") },
      { label: "Canon's driver download", source: "canon.com", link: "https://www.canon.com/support/" }
    ],
    check: ["cups-queue"],
    app: "print-settings",
    url: "https://wiki.archlinux.org/title/CUPS/Printer-specific_problems#Canon"
  },
  "printer.04e8": {
    title: "Samsung printer",
    summary: "Samsung lasers work with SpliX, from the AUR, or with HPLIP and Foomatic from the repositories, since HP took over Samsung's printers.",
    steps: [
      "Pick a driver: HPLIP and Foomatic install here; SpliX opens its AUR page.",
      PRINTER_QUEUE_STEP,
      "Print from any app."
    ],
    options: [
      { label: "HPLIP and Foomatic", source: "Arch repositories", packages: ["hplip", "foomatic-db"] },
      { label: "SpliX", source: "AUR", link: aur("splix") },
      { label: "HP's driver download", source: "support.hp.com", link: "https://support.hp.com/drivers" }
    ],
    check: ["cups-queue"],
    app: "print-settings",
    url: "https://wiki.archlinux.org/title/CUPS/Printer-specific_problems#Samsung"
  },
  "scanner": {
    title: "Scanner",
    summary: "Most scanners work with SANE, and Document Scanner is the app to scan with.",
    steps: [
      "Install SANE and Document Scanner.",
      "Unplug the scanner and plug it back in, so it is yours to use.",
      "Scan from Document Scanner."
    ],
    options: [
      { label: "SANE and Document Scanner", source: "Arch repositories", packages: ["sane", "simple-scan"] }
    ],
    app: "document-scanner",
    url: "https://wiki.archlinux.org/title/SANE"
  },
  "scanner.ipp": {
    title: "Driverless scanner",
    summary: "This device scans over IPP-USB, so sane-airscan drives it without a vendor driver.",
    steps: [
      "Install ipp-usb, sane-airscan and Document Scanner.",
      "Unplug the device and plug it back in.",
      "Scan from Document Scanner."
    ],
    options: [
      { label: "ipp-usb, sane-airscan and Document Scanner", source: "Arch repositories", packages: ["ipp-usb", "sane-airscan", "simple-scan"] }
    ],
    app: "document-scanner",
    url: "https://wiki.archlinux.org/title/SANE"
  },
  "scanner.04b8": {
    title: "Epson scanner",
    summary: "Many Epson scanners, including the scanner half of most Epson printers, work with SANE's own epson2 backend. Epson Scan 2, from the AUR (x86_64 only), covers newer models.",
    steps: [
      "Install SANE and Document Scanner, or open Epson Scan 2's AUR page.",
      "Unplug the scanner and plug it back in, so it is yours to use.",
      "Scan from Document Scanner."
    ],
    options: [
      { label: "SANE and Document Scanner", source: "Arch repositories", packages: ["sane", "simple-scan"] },
      { label: "Epson Scan 2, x86_64 only", source: "AUR", link: aur("epsonscan2") },
      { label: "Epson's scanner download", source: "epson.com", link: "https://epson.com/Support/wa00821" }
    ],
    app: "document-scanner",
    url: "https://wiki.archlinux.org/title/SANE/Scanner-specific_problems#Epson"
  },
  "scanner.04f9": {
    title: "Brother scanner",
    summary: "Brother scanners need Brother's brscan4 or brscan5 backend, from the AUR, on top of SANE and Document Scanner.",
    steps: [
      "Install SANE and Document Scanner, then open the brscan page for your model.",
      "Unplug the scanner and plug it back in.",
      "Scan from Document Scanner."
    ],
    options: [
      { label: "SANE and Document Scanner", source: "Arch repositories", packages: ["sane", "simple-scan"] },
      { label: "Brother brscan4", source: "AUR", link: aur("brscan4") },
      { label: "Brother brscan5, for newer models", source: "AUR", link: aur("brscan5") },
      { label: "Brother's scanner download", source: "support.brother.com", link: "https://support.brother.com/g/s/id/linux/en/" }
    ],
    app: "document-scanner",
    url: "https://wiki.archlinux.org/title/SANE/Scanner-specific_problems#Brother"
  },
  "camera": {
    title: "Camera",
    summary: "Cameras that connect over USB show their photos in Files once gvfs-gphoto2 is installed.",
    steps: [
      "Install gvfs-gphoto2.",
      "Unplug the camera and plug it back in.",
      "Open Files and pick the camera in the sidebar."
    ],
    options: [
      { label: "gvfs-gphoto2", source: "Arch repositories", packages: ["gvfs-gphoto2"] }
    ],
    app: "files",
    url: "https://wiki.archlinux.org/title/Libgphoto2"
  },
  "iphone": {
    title: "iPhone or iPad",
    summary: "An iPhone or iPad needs usbmuxd and the Apple file protocol to show its photos and app files in Files.",
    steps: [
      "Install usbmuxd and the Apple file protocol.",
      "Unplug the phone, plug it back in, and tap Trust on it.",
      "Open Files and pick the phone in the sidebar."
    ],
    options: [
      { label: "usbmuxd, gvfs-afc and gvfs-gphoto2", source: "Arch repositories", packages: ["usbmuxd", "gvfs-afc", "gvfs-gphoto2"] }
    ],
    app: "files",
    url: "https://wiki.archlinux.org/title/IOS"
  },
  "smartcard": {
    title: "Smart card reader",
    summary: "Smart cards, ID cards and security keys used as smart cards need the PC/SC daemon and its USB driver.",
    steps: [
      "Install the PC/SC daemon and the CCID driver.",
      "Enable the pcscd socket, as the Arch Wiki page below shows.",
      "Insert the card and use it from the browser or the app that asks for it."
    ],
    options: [
      { label: "PC/SC daemon and CCID driver", source: "Arch repositories", packages: ["pcsclite", "ccid"] }
    ],
    check: ["pcscd"],
    url: "https://wiki.archlinux.org/title/Smartcards"
  },
  "serial": {
    title: "Serial device",
    summary: "Boards and adapters that show up as a serial port (Arduino, ESP32, 3D printers, USB-serial cables) can be used once your user is in the uucp group.",
    steps: [
      "Add your user to the uucp group, as the Arch Wiki page below shows.",
      "Log out and back in.",
      "The device is /dev/ttyACM0 or /dev/ttyUSB0 for your app."
    ],
    options: [],
    check: ["uucp"],
    url: "https://wiki.archlinux.org/title/Working_with_the_serial_console"
  },
  "displaylink": {
    title: "DisplayLink dock",
    summary: "DisplayLink docks and adapters need DisplayLink's driver, which comes from the AUR or from Synaptics.",
    steps: [
      "Open the AUR page or Synaptics' download page and follow its instructions.",
      "Restart, then plug the dock in."
    ],
    options: [
      { label: "DisplayLink driver", source: "AUR", link: aur("displaylink") },
      { label: "Synaptics' driver download", source: "synaptics.com", link: "https://www.synaptics.com/products/displaylink-graphics/downloads" }
    ],
    url: "https://wiki.archlinux.org/title/DisplayLink"
  },
  "fingerprint": {
    title: "Fingerprint reader",
    summary: "Fingerprint readers work through fprintd. Omarchy's fingerprint setup, in Setup > Security, enrolls a finger and lets it unlock the screen.",
    steps: [
      "Install fprintd.",
      "Open the Omarchy menu, then Setup > Security > Fingerprint, and follow its prompts."
    ],
    options: [
      { label: "fprintd", source: "Arch repositories", packages: ["fprintd"] }
    ],
    url: "https://wiki.archlinux.org/title/Fprint"
  },
  "fingerprint.touchid": {
    title: "Touch ID",
    summary: "Linux can't use Touch ID on Apple Silicon Macs yet: the sensor sits behind Apple's Secure Enclave. There is nothing to install for it today.",
    steps: [
      "Use your password to unlock, or a FIDO2 security key from Setup > Security.",
      "This guide will say so once Linux supports the sensor."
    ],
    options: [],
    announce: false
  },
  "unknown": {
    title: "Device without a driver",
    summary: "Linux loaded no driver for this device. It may need one from its maker, or an app that talks to it directly.",
    steps: [
      "Look the device up by its ID on linux-hardware.org to see what others use with it.",
      "Search the Arch Wiki for its name.",
      "Install what they recommend."
    ],
    options: [],
    url: "https://linux-hardware.org/?id=usb:{vendor}-{product}"
  }
}

// The guides listed under GUIDES in the panel, in order.
var BROWSE = ["printer", "scanner", "camera", "iphone", "smartcard", "serial", "displaylink", "fingerprint"]

var ROLE_LABELS = {
  printer: "Printer",
  scanner: "Scanner",
  camera: "Camera",
  iphone: "iPhone or iPad",
  smartcard: "Smart card reader",
  serial: "Serial device",
  displaylink: "DisplayLink dock",
  fingerprint: "Fingerprint reader",
  unknown: "No driver loaded"
}

var ROLE_GLYPHS = {
  printer: String.fromCodePoint(0xf042a),
  scanner: String.fromCodePoint(0xf06ab),
  camera: String.fromCodePoint(0xf0100),
  iphone: String.fromCodePoint(0xf011c),
  smartcard: String.fromCodePoint(0xf0553),
  serial: String.fromCodePoint(0xf0553),
  displaylink: String.fromCodePoint(0xf0379),
  fingerprint: String.fromCodePoint(0xf0237),
  unknown: String.fromCodePoint(0xf0553)
}

// Nerd Font glyphs the panel draws, built from code points so this file reads
// without the font.
var GLYPHS = {
  usb: String.fromCodePoint(0xf0553),
  check: String.fromCodePoint(0xf012c),
  next: String.fromCodePoint(0xf0142),
  back: String.fromCodePoint(0xf0141),
  pkg: String.fromCodePoint(0xf03d3),
  link: String.fromCodePoint(0xf0337),
  app: String.fromCodePoint(0xf0493)
}

var MAX_DEVICES = 64

function validPackage(name) {
  return typeof name === "string" && /^[a-z0-9][a-z0-9@._+-]{0,63}$/.test(name)
}

function guide(key) {
  return Object.prototype.hasOwnProperty.call(GUIDES, key) ? GUIDES[key] : null
}

// Every package a guide or an app names, which the scan reports as installed
// or not.
function allPackages() {
  var seen = {}
  var out = []
  function add(name) {
    if (validPackage(name) && !seen[name]) {
      seen[name] = true
      out.push(name)
    }
  }
  for (var key in GUIDES) {
    var options = GUIDES[key].options || []
    for (var i = 0; i < options.length; i++) {
      var pkgs = options[i].packages || []
      for (var j = 0; j < pkgs.length; j++) add(pkgs[j])
    }
  }
  for (var app in APPS) add(APPS[app].pkg)
  return out
}

// The most specific guide for a role: the exact model, then driverless, then
// the vendor, then the role itself.
function guideFor(role, vendor, product, ipp) {
  var candidates = [role + "." + vendor + ":" + product]
  if (ipp) candidates.push(role + ".ipp")
  candidates.push(role + "." + vendor, role)
  for (var i = 0; i < candidates.length; i++) {
    if (guide(candidates[i])) return candidates[i]
  }
  return ""
}

function emptyState() {
  return { devices: [], packages: {}, uucp: false, pcscd: false, apple: false }
}

// Parses device-scan's output. Every field is checked against the shape the
// script prints; anything else is dropped.
function parseScan(text) {
  var state = emptyState()
  var lines = String(text || "").split("\n")
  for (var i = 0; i < lines.length && i < 1024; i++) {
    var f = lines[i].split("\t")
    if (f[0] === "D" && f.length === 8 && state.devices.length < MAX_DEVICES) {
      var vendor = f[2], product = f[3]
      if (!/^[0-9a-f]{4}$/.test(vendor) || !/^[0-9a-f]{4}$/.test(product)) continue
      if (!/^[0-9a-f]{4}:[0-9a-f]{4}:[0-9A-Za-z.-]{1,32}$/.test(f[1])) continue
      var roles = f[4].split(",").filter(function(r) { return Object.prototype.hasOwnProperty.call(ROLE_LABELS, r) })
      if (roles.length === 0) continue
      var ipp = f[5] === "1"
      var guides = []
      for (var r = 0; r < roles.length; r++) {
        var g = guideFor(roles[r], vendor, product, ipp)
        if (g) guides.push(g)
      }
      if (guides.length === 0) continue
      state.devices.push({
        key: f[1],
        vendor: vendor,
        product: product,
        roles: roles,
        ipp: ipp,
        queue: f[6] === "1",
        name: String(f[7]).slice(0, 60) || ("USB device " + vendor + ":" + product),
        guides: guides
      })
    } else if (f[0] === "P" && f.length === 2 && validPackage(f[1])) {
      state.packages[f[1]] = true
    } else if (f[0] === "G" && f[1] === "uucp") {
      state.uucp = true
    } else if (f[0] === "S" && f[1] === "pcscd") {
      state.pcscd = true
    } else if (f[0] === "A" && f[1] === "apple") {
      state.apple = true
    }
  }
  // An Apple Silicon laptop's Touch ID sits on no bus the scan reads; it is
  // listed so it is not a mystery, and never announced.
  if (state.apple && !state.devices.some(function(d) { return d.roles.indexOf("fingerprint") !== -1 })) {
    state.devices.push({
      key: "platform:touchid", vendor: "", product: "", roles: ["fingerprint"], ipp: false,
      queue: false, name: "Touch ID", guides: ["fingerprint.touchid"]
    })
  }
  return state
}

function optionInstalled(option, state) {
  var pkgs = option.packages || []
  if (pkgs.length === 0) return false
  for (var i = 0; i < pkgs.length; i++) {
    if (!state.packages[pkgs[i]]) return false
  }
  return true
}

function checkPasses(check, device, state) {
  if (check === "cups-queue") return !!(device && device.queue)
  if (check === "uucp") return state.uucp
  if (check === "pcscd") return state.pcscd
  return false
}

// A guide is satisfied once one of its installable options is fully installed
// and every check passes. A guide with nothing to install or check (an AUR-only
// driver, a device with no driver at all) can't be confirmed, so it never is.
function guideReady(key, device, state) {
  var g = guide(key)
  if (!g) return true
  var options = g.options || []
  var installable = false
  var installed = false
  for (var i = 0; i < options.length; i++) {
    if ((options[i].packages || []).length === 0) continue
    installable = true
    if (optionInstalled(options[i], state)) installed = true
  }
  if (installable && !installed) return false
  var checks = g.check || []
  for (var c = 0; c < checks.length; c++) {
    if (!checkPasses(checks[c], device, state)) return false
  }
  return installable || checks.length > 0
}

function deviceReady(device, state) {
  for (var i = 0; i < device.guides.length; i++) {
    if (!guideReady(device.guides[i], device, state)) return false
  }
  return true
}

function deviceAnnounced(device) {
  for (var i = 0; i < device.guides.length; i++) {
    var g = guide(device.guides[i])
    if (g && g.announce !== false) return true
  }
  return false
}

function pendingDevices(state) {
  return state.devices.filter(function(d) { return deviceAnnounced(d) && !deviceReady(d, state) })
}

// The fixed notification text for a device: its kind, never its name, which
// is whatever the device says about itself.
function notificationFor(device) {
  var roles = device.roles
  if (roles.indexOf("printer") !== -1 && roles.indexOf("scanner") !== -1) return "Printer and scanner connected"
  for (var i = 0; i < BROWSE.length; i++) {
    if (roles.indexOf(BROWSE[i]) !== -1) return ROLE_LABELS[BROWSE[i]] + " connected"
  }
  return "USB device connected"
}

function roleText(device) {
  return device.roles.map(function(r, i) {
    var label = ROLE_LABELS[r] || r
    return i === 0 || r === "iphone" ? label : label.toLowerCase()
  }).join(" and ")
}

function glyphFor(roles) {
  return ROLE_GLYPHS[roles && roles[0]] || ROLE_GLYPHS.unknown
}

// A guide's link, with a device's id filled in where the guide asks for it.
function guideUrl(key, device) {
  var g = guide(key)
  if (!g || !g.url) return ""
  var url = g.url
  if (url.indexOf("{vendor}") !== -1) {
    if (!device) return ""
    url = url.replace("{vendor}", device.vendor).replace("{product}", device.product)
  }
  return url
}

// Only https links to the hosts above are ever opened.
function safeUrl(url) {
  var m = /^https:\/\/([a-z0-9.-]+)(\/[A-Za-z0-9._~%!$&'()*+,;=:@\/?#-]*)?$/.exec(String(url || ""))
  return !!m && LINK_HOSTS.indexOf(m[1]) !== -1
}

if (typeof module !== "undefined") {
  module.exports = {
    GUIDES: GUIDES, APPS: APPS, GLYPHS: GLYPHS, BROWSE: BROWSE, LINK_HOSTS: LINK_HOSTS,
    validPackage: validPackage, guide: guide, allPackages: allPackages, guideFor: guideFor,
    parseScan: parseScan, optionInstalled: optionInstalled, guideReady: guideReady,
    deviceReady: deviceReady, deviceAnnounced: deviceAnnounced, pendingDevices: pendingDevices,
    notificationFor: notificationFor, roleText: roleText, glyphFor: glyphFor,
    guideUrl: guideUrl, safeUrl: safeUrl, emptyState: emptyState
  }
}
