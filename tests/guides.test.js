// Loads Guides.js (a QML JavaScript library) in Node and checks its logic.
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const vm = require("node:vm")

const source = fs.readFileSync(path.join(__dirname, "..", "Guides.js"), "utf8").replace(/^\.pragma library\n/, "")
const sandbox = { module: { exports: {} } }
vm.runInNewContext(source, sandbox)
const G = sandbox.module.exports

const tests = []
const test = (name, fn) => tests.push([name, fn])

const scan = (lines) => G.parseScan(lines.join("\n"))

test("every guide option either installs official packages or links to an allowed page", () => {
  for (const [key, guide] of Object.entries(G.GUIDES)) {
    for (const option of guide.options || []) {
      const packages = option.packages || []
      assert.ok(packages.length > 0 || option.link, `${key}: ${option.label}`)
      assert.ok(!(packages.length > 0 && option.link), `${key}: ${option.label} does both`)
      for (const name of packages) assert.ok(G.validPackage(name), `${key}: ${name}`)
      if (option.link) assert.ok(G.safeUrl(option.link), `${key}: ${option.link}`)
      if (option.source === "AUR") assert.equal(packages.length, 0, `${key}: AUR option installs`)
    }
    if (guide.url && !guide.url.includes("{")) assert.ok(G.safeUrl(guide.url), `${key}: ${guide.url}`)
  }
})

test("only https links to the listed hosts are allowed", () => {
  assert.ok(G.safeUrl("https://wiki.archlinux.org/title/CUPS"))
  assert.ok(!G.safeUrl("http://wiki.archlinux.org/title/CUPS"))
  assert.ok(!G.safeUrl("https://wiki.archlinux.org.evil.example/"))
  assert.ok(!G.safeUrl("https://evil.example/?u=https://wiki.archlinux.org"))
  assert.ok(!G.safeUrl("file:///etc/passwd"))
  assert.ok(!G.safeUrl("https://wiki.archlinux.org/a b"))
})

test("the most specific guide wins", () => {
  assert.equal(G.guideFor("printer", "04b8", "1120", false), "printer.04b8")
  assert.equal(G.guideFor("printer", "04b8", "1120", true), "printer.ipp")
  assert.equal(G.guideFor("printer", "1234", "0001", false), "printer")
  assert.equal(G.guideFor("scanner", "03f0", "0053", true), "scanner.ipp")
})

test("an Epson printer and scanner is pending until a driver, SANE and a queue are in", () => {
  const device = "D\t04b8:1120:1-1\t04b8\t1120\tprinter,scanner\t0\t0\tEPSON L380 Series"
  let state = scan([device])
  assert.equal(state.devices[0].guides.join(","), "printer.04b8,scanner.04b8")
  assert.equal(G.pendingDevices(state).length, 1)

  state = scan([device, "P\tgutenprint", "P\tsane", "P\tsimple-scan"])
  assert.equal(G.pendingDevices(state).length, 1, "no queue yet")

  state = scan([device.replace("\t0\t0\t", "\t0\t1\t"), "P\tgutenprint", "P\tsane", "P\tsimple-scan"])
  assert.equal(G.pendingDevices(state).length, 0)
})

test("a driverless printer is ready once ipp-usb is in", () => {
  const device = "D\t03f0:0053:1-2\t03f0\t0053\tprinter\t1\t0\tHP LaserJet"
  assert.equal(G.pendingDevices(scan([device])).length, 1)
  assert.equal(G.pendingDevices(scan([device, "P\tipp-usb"])).length, 0)
})

test("a serial board waits for the uucp group, a card reader for the PC/SC socket", () => {
  const serial = "D\t0403:6001:1-7\t0403\t6001\tserial\t0\t0\tFTDI"
  assert.equal(G.pendingDevices(scan([serial])).length, 1)
  assert.equal(G.pendingDevices(scan([serial, "G\tuucp"])).length, 0)
  const reader = "D\t076b:3031:1-8\t076b\t3031\tsmartcard\t0\t0\tReader"
  assert.equal(G.pendingDevices(scan([reader, "P\tpcsclite", "P\tccid"])).length, 1)
  assert.equal(G.pendingDevices(scan([reader, "P\tpcsclite", "P\tccid", "S\tpcscd"])).length, 0)
})

test("Touch ID is listed on an Apple laptop and never announced", () => {
  const state = scan(["A\tapple"])
  assert.equal(state.devices.length, 1)
  assert.equal(state.devices[0].key, "platform:touchid")
  assert.equal(G.pendingDevices(state).length, 0)
})

test("malformed records are dropped", () => {
  const state = scan([
    "D\t04b8:1120\t04b8\t1120\tprinter\t0\t0\tshort key",
    "D\t04b8:1120:1-1\tXXXX\t1120\tprinter\t0\t0\tbad vendor",
    "D\t04b8:1120:1-1\t04b8\t1120\troot\t0\t0\tbad role",
    "D\t04b8:1120:1-1\t04b8\t1120\tprinter\t0\t0",
    "P\t-rf",
    "P\tgood-name"
  ])
  assert.equal(state.devices.length, 0)
  assert.equal(Object.keys(state.packages).join(","), "good-name")
})

test("the device list is capped", () => {
  const lines = []
  for (let i = 0; i < 500; i++) lines.push(`D\t04b8:1120:1-${i}\t04b8\t1120\tprinter\t0\t0\tPrinter ${i}`)
  assert.ok(scan(lines).devices.length <= 64)
})

test("notifications say the kind of device, never its name", () => {
  const state = scan(["D\t04b8:1120:1-1\t04b8\t1120\tprinter,scanner\t0\t0\t<b>Evil</b>"])
  assert.equal(G.notificationFor(state.devices[0]), "Printer and scanner connected")
  const camera = scan(["D\t04a9:3218:1-4\t04a9\t3218\tcamera\t0\t0\tEOS"]).devices[0]
  assert.equal(G.notificationFor(camera), "Camera connected")
})

test("the unknown guide links to the device's own id", () => {
  const device = scan(["D\t1234:abcd:1-9\t1234\tabcd\tunknown\t0\t0\tThing"]).devices[0]
  assert.equal(G.guideUrl("unknown", device), "https://linux-hardware.org/?id=usb:1234-abcd")
  assert.ok(G.safeUrl(G.guideUrl("unknown", device)))
})

let failed = 0
for (const [name, fn] of tests) {
  try {
    fn()
    console.log(`  ok   ${name}`)
  } catch (error) {
    failed++
    console.log(`  FAIL ${name}\n       ${error.message}`)
  }
}
process.exit(failed ? 1 : 0)
