import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import Quickshell
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "Guides.js" as Guides

// The bar icon and its panel: the connected devices that need something, the
// guides to browse, and one guide at a time with what to install.
Panel {
  id: root
  moduleName: "io.github.avillagran.device-guide"
  ipcTarget: "io.github.avillagran.device-guide"

  readonly property var service: bar && bar.shell && typeof bar.shell.serviceFor === "function"
    ? bar.shell.serviceFor("io.github.avillagran.device-guide") : null
  readonly property var snapshot: service ? service.snapshot : Guides.emptyState()
  readonly property var pending: service ? service.pending : []

  readonly property color foreground: bar ? bar.foreground : Commons.Color.foreground
  readonly property color dim: Qt.darker(foreground, 1.55)
  readonly property string fontFamily: bar ? bar.fontFamily : Style.font.family

  // "home", or "guide" with the guides of one device or a single guide.
  property string view: "home"
  property var viewGuides: []
  property string viewDeviceKey: ""
  property int cursor: 0
  property bool cursorActive: false
  property string notice: ""

  readonly property var viewDevice: {
    if (!viewDeviceKey) return null
    for (var i = 0; i < snapshot.devices.length; i++) {
      if (snapshot.devices[i].key === viewDeviceKey) return snapshot.devices[i]
    }
    return null
  }

  // Devices that need something first, then the ones that are set up.
  readonly property var homeDevices: {
    var waiting = []
    var rest = []
    for (var i = 0; i < snapshot.devices.length; i++) {
      var d = snapshot.devices[i]
      if (Guides.deviceAnnounced(d) && !Guides.deviceReady(d, snapshot)) waiting.push(d)
      else rest.push(d)
    }
    return waiting.concat(rest)
  }

  // Every line of the current view. Rows with an `activate` take the cursor.
  readonly property var rows: view === "home" ? homeRows() : guideRows()

  readonly property var focusable: {
    var out = []
    for (var i = 0; i < rows.length; i++) if (rows[i].activate) out.push(i)
    return out
  }

  function homeRows() {
    var out = []
    if (homeDevices.length > 0) {
      out.push({ type: "header", text: "CONNECTED" })
      for (var i = 0; i < homeDevices.length; i++) {
        var d = homeDevices[i]
        var announced = Guides.deviceAnnounced(d)
        var ready = announced && Guides.deviceReady(d, snapshot)
        out.push({
          type: "row",
          glyph: Guides.glyphFor(d.roles),
          title: d.name,
          subtitle: Guides.roleText(d) + (!announced ? " · nothing to install yet" : (ready ? " · set up" : " · needs software")),
          trailing: ready ? Guides.GLYPHS.check : Guides.GLYPHS.next,
          activate: "device",
          payload: d.key
        })
      }
      out.push({ type: "separator" })
    }
    out.push({ type: "header", text: "GUIDES" })
    for (var j = 0; j < Guides.BROWSE.length; j++) {
      var key = Guides.BROWSE[j]
      var g = Guides.guide(key)
      out.push({
        type: "row",
        glyph: Guides.glyphFor([key]),
        title: g.title,
        subtitle: "",
        trailing: Guides.GLYPHS.next,
        activate: "guide",
        payload: key
      })
    }
    return out
  }

  function guideRows() {
    var out = [{ type: "row", glyph: Guides.GLYPHS.back, title: "Back", subtitle: "", trailing: "", activate: "back", payload: "" }]
    var device = viewDevice
    for (var i = 0; i < viewGuides.length; i++) {
      var key = viewGuides[i]
      var g = Guides.guide(key)
      if (!g) continue
      out.push({ type: "separator" })
      if (device || viewGuides.length > 1) out.push({ type: "title", text: g.title })
      out.push({ type: "text", text: g.summary })
      for (var s = 0; s < g.steps.length; s++) {
        out.push({ type: "step", number: s + 1, text: g.steps[s] })
      }
      var options = g.options || []
      if (options.length > 0) out.push({ type: "header", text: options.length > 1 ? "CHOOSE ONE" : "SOFTWARE" })
      for (var o = 0; o < options.length; o++) {
        var option = options[o]
        var installed = Guides.optionInstalled(option, snapshot)
        var packages = option.packages || []
        out.push({
          type: "row",
          glyph: packages.length > 0 ? Guides.GLYPHS.pkg : Guides.GLYPHS.link,
          title: option.label,
          subtitle: packages.length > 0 ? option.source + " · " + packages.join(", ") : option.source + " · opens in the browser",
          trailing: installed ? Guides.GLYPHS.check : (packages.length > 0 ? "Install" : "Open"),
          activate: installed ? "" : (packages.length > 0 ? "install" : "link"),
          payload: packages.length > 0 ? { guide: key, option: o } : option.link
        })
      }
      if (g.app && service && service.appAvailable(g.app)) {
        out.push({ type: "row", glyph: Guides.GLYPHS.app, title: Guides.APPS[g.app].label, subtitle: "", trailing: "", activate: "app", payload: g.app })
      }
      var url = Guides.guideUrl(key, device)
      if (url && Guides.safeUrl(url)) {
        out.push({ type: "row", glyph: Guides.GLYPHS.link, title: key === "unknown" ? "Look it up on linux-hardware.org" : "Read more on the Arch Wiki", subtitle: "", trailing: "", activate: "link", payload: url })
      }
    }
    return out
  }

  function heroTitle() {
    if (view === "home") return "Device Guide"
    if (viewDevice) return viewDevice.name
    var g = viewGuides.length > 0 ? Guides.guide(viewGuides[0]) : null
    return g ? g.title : "Device Guide"
  }

  function heroMeta() {
    if (view !== "home") return viewDevice ? Guides.roleText(viewDevice) : "Guide"
    if (!service) return "Starting"
    if (pending.length === 1) return "1 device needs software"
    if (pending.length > 1) return pending.length + " devices need software"
    return "Connected devices work"
  }

  function showHome() {
    view = "home"
    viewGuides = []
    viewDeviceKey = ""
    notice = ""
    cursor = 0
    if (panelFlick) panelFlick.contentY = 0
  }

  function showGuides(keys, deviceKey) {
    view = "guide"
    viewGuides = keys
    viewDeviceKey = deviceKey || ""
    notice = ""
    cursor = 0
    if (panelFlick) panelFlick.contentY = 0
  }

  function activateRow(row) {
    if (!row || !row.activate) return
    if (row.activate === "back") {
      showHome()
    } else if (row.activate === "guide") {
      showGuides([row.payload], "")
    } else if (row.activate === "device") {
      for (var i = 0; i < snapshot.devices.length; i++) {
        if (snapshot.devices[i].key === row.payload) showGuides(snapshot.devices[i].guides, row.payload)
      }
    } else if (row.activate === "install") {
      if (service && service.install(row.payload.guide, row.payload.option)) {
        notice = "A terminal opened to install the packages. This panel updates when they are in."
      }
    } else if (row.activate === "app") {
      if (service) service.openApp(row.payload)
      root.close()
    } else if (row.activate === "link") {
      if (service && service.openUrl(row.payload)) root.close()
    }
  }

  function moveCursor(dy) {
    if (focusable.length === 0) return
    cursorActive = true
    cursor = Math.max(0, Math.min(focusable.length - 1, cursor + dy))
    scrollCursorIntoView()
  }

  function scrollCursorIntoView() {
    if (!panelFlick || !rowColumn) return
    var index = focusable[cursor]
    var item = rowRepeater.itemAt(index)
    if (!item) return
    Qt.callLater(function() {
      var margin = Style.space(6)
      var point = item.mapToItem(panelFlick.contentItem, 0, 0)
      var maxY = Math.max(0, panelFlick.contentHeight - panelFlick.height)
      if (point.y < panelFlick.contentY + margin) panelFlick.contentY = Math.max(0, point.y - margin)
      else if (point.y + item.height > panelFlick.contentY + panelFlick.height - margin)
        panelFlick.contentY = Math.min(maxY, point.y + item.height + margin - panelFlick.height)
    })
  }

  property Item panelFlick: null
  property Item rowColumn: null

  implicitWidth: button.implicitWidth
  implicitHeight: button.implicitHeight

  onOpenedChanged: {
    if (opened) {
      cursorActive = false
      showHome()
      if (service) service.refresh()
    }
  }

  onRowsChanged: if (cursor >= focusable.length) cursor = Math.max(0, focusable.length - 1)

  // While the panel is open, a terminal may be installing packages: look again
  // every few seconds so an option turns into a check mark when it is done.
  Timer {
    interval: 4000
    repeat: true
    running: root.opened && root.view === "guide"
    onTriggered: if (root.service) root.service.refresh()
  }

  BarIconButton {
    id: button
    anchors.fill: parent
    bar: root.bar
    text: Guides.GLYPHS.usb
    labelText: root.pending.length > 0 && !(root.bar && root.bar.vertical) ? String(root.pending.length) : ""
    slotSize: Style.bar.iconSlot * (labelText !== "" ? 1.6 : 1)
    opacity: root.pending.length > 0 ? 1.0 : 0.6
    onPressed: function(buttonCode) {
      if (buttonCode === Qt.RightButton) {
        if (root.service) root.service.refresh()
      } else {
        root.toggle()
      }
    }
  }

  KeyboardPanel {
    id: panel
    anchorItem: button
    owner: root
    bar: root.bar
    open: root.opened
    focusTarget: keyCatcher
    contentWidth: panel.fittedContentWidth(Style.space(400))
    contentHeight: panel.fittedContentHeight(column.implicitHeight, Style.space(600))

    PanelKeyCatcher {
      id: keyCatcher
      anchors.fill: parent
      onMoveRequested: function(dx, dy) {
        if (!root.cursorActive) { root.cursorActive = true; return }
        root.moveCursor(dy)
      }
      onActivateRequested: {
        if (!root.cursorActive) { root.cursorActive = true; return }
        root.activateRow(root.rows[root.focusable[root.cursor]])
      }
      onReturnRequested: if (root.view !== "home") root.showHome()
      onCloseRequested: {
        if (root.view !== "home") root.showHome()
        else root.close()
      }
      onTabRequested: function(direction) { root.switchPanel(direction) }

      Flickable {
        id: flick
        anchors.fill: parent
        contentWidth: width
        contentHeight: column.implicitHeight
        clip: true
        boundsBehavior: Flickable.StopAtBounds
        flickableDirection: Flickable.VerticalFlick
        interactive: contentHeight > height
        ScrollBar.vertical: ScrollBar { policy: ScrollBar.AsNeeded }
        Component.onCompleted: root.panelFlick = flick

        Column {
          id: column
          width: flick.width
          spacing: Style.space(10)
          Component.onCompleted: root.rowColumn = column

          PanelHero {
            width: parent.width
            title: root.heroTitle()
            meta: root.heroMeta()
            foreground: root.foreground
            fontFamily: root.fontFamily
            iconComponent: Component {
              Text {
                textFormat: Text.PlainText
                text: root.viewDevice ? Guides.glyphFor(root.viewDevice.roles)
                  : (root.view === "guide" && root.viewGuides.length > 0 ? Guides.glyphFor([String(root.viewGuides[0]).split(".")[0]]) : Guides.GLYPHS.usb)
                color: root.foreground
                font.family: root.fontFamily
                font.pixelSize: Style.font.display
              }
            }
          }

          Text {
            textFormat: Text.PlainText
            visible: root.notice !== ""
            width: parent.width
            text: root.notice
            color: root.dim
            font.family: root.fontFamily
            font.pixelSize: Style.font.bodySmall
            wrapMode: Text.WordWrap
          }

          Repeater {
            id: rowRepeater
            model: root.rows

            Loader {
              required property var modelData
              required property int index
              width: column.width
              sourceComponent: modelData.type === "row" ? rowComponent
                : modelData.type === "header" ? headerComponent
                : modelData.type === "separator" ? separatorComponent
                : modelData.type === "title" ? titleComponent
                : modelData.type === "step" ? stepComponent
                : textComponent
              onLoaded: {
                item.row = modelData
                item.rowIndex = index
              }
            }
          }
        }
      }
    }
  }

  Component {
    id: headerComponent
    PanelSectionHeader {
      property var row: null
      property int rowIndex: 0
      text: row ? row.text : ""
      foreground: root.foreground
      fontFamily: root.fontFamily
    }
  }

  Component {
    id: separatorComponent
    PanelSeparator {
      property var row: null
      property int rowIndex: 0
      foreground: root.foreground
    }
  }

  Component {
    id: titleComponent
    Text {
      property var row: null
      property int rowIndex: 0
      textFormat: Text.PlainText
      text: row ? row.text : ""
      color: root.foreground
      font.family: root.fontFamily
      font.pixelSize: Style.font.heading
      font.bold: true
      wrapMode: Text.WordWrap
    }
  }

  Component {
    id: textComponent
    Text {
      property var row: null
      property int rowIndex: 0
      textFormat: Text.PlainText
      text: row ? row.text : ""
      color: root.dim
      font.family: root.fontFamily
      font.pixelSize: Style.font.bodySmall
      wrapMode: Text.WordWrap
      lineHeight: 1.15
    }
  }

  Component {
    id: stepComponent
    Row {
      property var row: null
      property int rowIndex: 0
      spacing: Style.space(8)

      Text {
        id: stepNumber
        textFormat: Text.PlainText
        text: row ? String(row.number) + "." : ""
        color: root.foreground
        font.family: root.fontFamily
        font.pixelSize: Style.font.bodySmall
        width: Style.space(16)
      }

      Text {
        textFormat: Text.PlainText
        text: row ? row.text : ""
        color: root.foreground
        font.family: root.fontFamily
        font.pixelSize: Style.font.bodySmall
        wrapMode: Text.WordWrap
        width: parent.width - stepNumber.width - parent.spacing
        lineHeight: 1.15
      }
    }
  }

  Component {
    id: rowComponent
    CursorSurface {
      id: rowSurface
      property var row: null
      property int rowIndex: 0
      readonly property int focusIndex: root.focusable.indexOf(rowIndex)

      hasCursor: root.cursorActive && focusIndex !== -1 && root.cursor === focusIndex
      foreground: root.foreground
      implicitHeight: rowContent.implicitHeight + Style.spacing.rowPaddingX

      MouseArea {
        anchors.fill: parent
        hoverEnabled: true
        enabled: !!(rowSurface.row && rowSurface.row.activate)
        cursorShape: enabled ? Qt.PointingHandCursor : Qt.ArrowCursor
        onEntered: {
          root.cursorActive = true
          if (rowSurface.focusIndex !== -1) root.cursor = rowSurface.focusIndex
        }
        onClicked: root.activateRow(rowSurface.row)
      }

      RowLayout {
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.verticalCenter: parent.verticalCenter
        anchors.leftMargin: Style.space(10)
        anchors.rightMargin: Style.space(10)
        spacing: Style.space(8)

        Text {
          textFormat: Text.PlainText
          text: rowSurface.row ? rowSurface.row.glyph : ""
          color: root.foreground
          font.family: root.fontFamily
          font.pixelSize: Style.font.icon
          Layout.alignment: Qt.AlignVCenter
        }

        ColumnLayout {
          id: rowContent
          Layout.fillWidth: true
          spacing: Style.space(1)

          Text {
            textFormat: Text.PlainText
            Layout.fillWidth: true
            text: rowSurface.row ? rowSurface.row.title : ""
            color: root.foreground
            font.family: root.fontFamily
            font.pixelSize: Style.font.body
            wrapMode: Text.WordWrap
          }

          Text {
            textFormat: Text.PlainText
            Layout.fillWidth: true
            visible: text !== ""
            text: rowSurface.row ? rowSurface.row.subtitle : ""
            color: root.dim
            font.family: root.fontFamily
            font.pixelSize: Style.font.caption
            wrapMode: Text.WordWrap
          }
        }

        Text {
          textFormat: Text.PlainText
          visible: text !== ""
          text: rowSurface.row ? rowSurface.row.trailing : ""
          color: rowSurface.row && rowSurface.row.activate ? root.foreground : root.dim
          font.family: root.fontFamily
          font.pixelSize: Style.font.bodySmall
          Layout.alignment: Qt.AlignVCenter
        }
      }
    }
  }
}
