# Research notes: a simple SH1106 OLED extension

Research date: 2026-08-17.

## What the supplied projects actually are

* [`fizban99/microbit_ssd1306`](https://github.com/fizban99/microbit_ssd1306) is a **MicroPython** library, not a MakeCode extension.  It documents the usual micro:bit I2C wiring (SCL/P19, SDA/P20) and is therefore useful as a hardware reference, but it has neither Blocks nor a MakeCode simulator.
* The likely MakeCode counterpart is [`makecode-extensions/OLED12864_I2C`](https://github.com/makecode-extensions/OLED12864_I2C).  Its README explicitly says that part of its driver is based on fizban99's work.  It provides Blocks, a 1 KiB TypeScript framebuffer and a `pxtparts.json`/SVG drawing for the MakeCode **wiring view**.  It does **not** provide a live OLED-pixel simulation; its `pxt.json` has no `simFiles`.
* [`JordanElectronics/pxt-oled-sh1106`](https://github.com/JordanElectronics/pxt-oled-sh1106) is a real SH1106 MakeCode package, but its last commit was in 2018 and it carries an old C++/mbed port.  It exposes `init(height, width)`, `clear`, text cursor, two filled-rectangle blocks, `showString`, and `showNumber`.  Its TypeScript implementations log strings/numbers to the simulator console, rather than drawing an OLED visual.  Its `pxt.json` also has no `simFiles`.

The static component/wiring picture in `OLED12864_I2C` may be the “OLED in MakeCode” feature being remembered.  That is worth retaining.  A true live display would be new work, not behavior available in either upstream package.

## The essential SH1106 difference

The SH1106 has 132 by 64 bits of display RAM, while the common module exposes a 128 by 64 panel.  The controller datasheet describes 132 segment outputs, 64 commons, 132 by 64 SRAM, page addressing, and I2C support: [SH1106 datasheet](https://www.displayfuture.com/Display/datasheet/controller/SH1106.pdf).

For the usual 128 by 64 panel, the 128 display bytes begin at RAM column **2**.  For each of eight pages, write the page and column before the data:

```text
0xB0 + page       select page 0..7
0x02              lower column address (column 2)
0x10              upper column address
0x40 + 128 bytes  data-control byte followed by that page's pixels
```

Jordan's driver implements precisely this pattern: [`sendDisplayBuffer()`](https://github.com/JordanElectronics/pxt-oled-sh1106/blob/master/Adafruit_SH1106.h) fixes `m_col = 2`, selects `0xB0 + page`, then sends the page in 16-byte I2C chunks.  Its C++ uses `0x78`, which is the 8-bit write form of the normal MakeCode 7-bit `0x3C` address.  MakeCode's I2C APIs expect a **7-bit** address; its documentation explains that an 8-bit address must be halved: [I2C address format](https://makecode.microbit.org/reference/pins/i2c-read-buffer).

The new driver should use this page-based flush and reset column 2 on **every** page.  It should not directly copy the SSD1306 command sequence that uses `0x21`/`0x22` column/page ranges and SSD1306-specific setup.  The SSD1306 MakeCode source illustrates those incompatible commands: [`OLED12864_I2C.ts`](https://github.com/makecode-extensions/OLED12864_I2C/blob/master/OLED12864_I2C.ts).

Most modules use I2C address `0x3C`; some are configured as `0x3D`.  Start with `0x3C` and make an alternate-address option available only in an Advanced area or as a small `start OLED at address` overload.

## Recommended first-release experience

Use one plainly named **SH1106 OLED** block category and make the basic blocks work without any configuration:

1. `start OLED` — default 128 by 64 and address `0x3C`; initialize and clear it.
2. `clear OLED`
3. `show text [Hello!] on line [0]`
4. `show number [0] on line [0]`

Use a 5 by 7 font, lines 0 through 7, and replace/clear a line before redrawing it.  That gives a child predictable counters and messages without cursor positions, buffers, zoom, colors, or a separate `draw` block.  Implement a 1024-byte framebuffer internally, clip long text, and flush immediately after each public block.

Keep optional pixel/line/rectangle/invert/address blocks out of the beginner category; add them later under **More** only when needed.  This avoids the broad, partially exposed shape API in the older SH1106 project and the many coordinate/zoom choices in the SSD1306 package.

Document the wiring prominently: the micro:bit's I2C signals are P19/SCL and P20/SDA ([micro:bit pin reference](https://makecode.microbit.org/v1/device/pins)); also connect GND and power the module only at the voltage marked appropriate by its board.

## Simulator recommendation

The MakeCode reference states that ordinary I2C reads need real hardware and are not supported in the simulator ([I2C simulator limitation](https://makecode.microbit.org/reference/pins/i2c-read-buffer)).  A TypeScript hardware driver can still maintain the same framebuffer in simulation, so the new extension should at minimum log visible text meaningfully (for example `OLED line 0: Hello!`) and include the static `pxtparts` wiring SVG.

For a genuine pixel display beside the micro:bit simulator, add and test a custom extension simulator.  `pxt.json` supports a `simFiles` list ([PXT configuration reference](https://makecode.com/extensions/pxt-json)); PXT's simulator/shim documentation explains that simulator sources must match the exposed API ([PXT sim-shim guide](https://makecode.com/simshim)).  Treat that visual simulator as a separate deliverable with an automated/manual test because neither upstream project provides a reusable implementation.

## Implementation guardrails

* Use 7-bit addresses in TypeScript (`0x3C`/`0x3D`), not the old driver's `0x78` wire byte.
* Check/clip all coordinates and text-line values.  Never address outside the 1024-byte framebuffer.
* Re-send the page and column commands before each page; a single full-buffer write is SSD1306-oriented and shifts an SH1106 image.
* Write command/data control bytes correctly (`0x00` commands, `0x40` data).
* Verify on a physical SH1106 module after the MakeCode build succeeds; simulation cannot prove I2C communication or the module's power/address configuration.
