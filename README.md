# Device Guide

An Omarchy plugin that notices when you plug in a USB device that needs software, and tells you what to get.

Plug in a printer and a notification says "Printer connected". Click it, or the Device Guide icon in the bar, and the panel shows the device with a short guide: which driver to use, where it comes from, and the steps to finish. Devices that already work (keyboards, mice, drives, webcams, phones in file-transfer mode, hubs, security keys) stay quiet.

![Device Guide](preview.png)

## What it covers

- **Printers**: Gutenprint and Foomatic, HPLIP for HP and Samsung, driverless IPP-USB printers, and the Epson, Brother and Canon drivers.
- **Scanners**: SANE and Document Scanner, sane-airscan for driverless scanners, and the Epson and Brother backends.
- **Cameras** (gvfs-gphoto2) and **iPhones or iPads** (usbmuxd and the Apple file protocol).
- **Smart card readers**, **serial boards** (Arduino, ESP32, USB-serial cables), **DisplayLink docks** and **fingerprint readers**.
- **Touch ID** on Apple Silicon laptops, which Linux can't use yet: listed so it is not a mystery, never announced.

The guides are also available from the panel without any device connected, for network printers and anything else.

## How installing works

Each guide lists its options. Two kinds exist:

- **Install** options name packages from the official Arch repositories. Choosing one opens a visible terminal that lists the packages and asks before doing anything. If you agree, it runs Omarchy's own `omarchy-pkg-add` with exactly those package names, and Omarchy asks for your password. Nothing installs without that confirmation.
- **Open** options are pages: an AUR package or the maker's download site. They open in your browser and the plugin does nothing else. The plugin never builds AUR packages or runs vendor installers.

After installing, the guide tells you the last step, such as adding the printer in Print Settings or plugging the device in again, and the panel marks the option as installed.

## Install

```sh
omarchy plugin add https://github.com/avillagran/omarchy-device-guide --enable
```

Or install it from the plugin marketplace. The bar icon goes to the right section; move it like any other widget.

### Requirements

Everything the plugin calls ships with Omarchy: `udevadm`, `pacman`, `xdg-terminal-exec`, `omarchy-notification-send`, `omarchy-shell` and `omarchy-pkg-add`. It also uses `lpstat` (from CUPS) when it is installed, to tell whether a printer already has a queue. Node.js is needed only to run the tests.

## Remove

```sh
omarchy plugin remove io.github.avillagran.device-guide
```

The plugin keeps no files of its own outside its folder, so removing it removes everything it added. Packages you installed through a guide stay installed; remove them as usual if you no longer want them.

## What it does on your system

- Runs `udevadm monitor` for USB events while the shell is running. Each event only triggers a new look at the connected devices, a few seconds later.
- Reads `/sys/bus/usb/devices` with `bin/device-scan`, which runs as you and changes nothing. It also asks `pacman -Qq` which of the guides' packages are installed, `lpstat -v` whether a printer has a queue, and whether you are in the `uucp` group.
- Sends a notification with a fixed text per kind of device ("Printer connected"). The device's own name is shown only inside the panel, as plain text.
- Opens links only over https, and only to the Arch Wiki, the AUR, linux-hardware.org and the makers' support sites listed in `Guides.js`.
- Writes no files, keeps no history, and makes no network requests.

## Development

```sh
tests/run
```

`tests/run` runs `bin/device-scan` against a fake sysfs tree with `pacman`, `lpstat` and `id` stubbed, and checks the guides' logic in `Guides.js` with Node.

## License

MIT. See [LICENSE](LICENSE).
