# SH1106 OLED for micro:bit

A small, child-friendly MakeCode extension for a **128×64 I2C OLED with an
SH1106 controller**. It is deliberately compatible in spirit with the familiar
`OLED12864_I2C` extension, but uses the SH1106 power-up sequence and its
two-column display-RAM offset.

## Connect the display

| OLED pin | micro:bit pin |
| --- | --- |
| VCC | 3V |
| GND | GND |
| SCL | P19 |
| SDA | P20 |

Most modules use I2C address **0x3C**. If the screen stays blank, change the
address field in the `connect SH1106 OLED` block to **0x3D**.

## First program

Put these blocks in `on start`:

```blocks
SH1106_OLED.init(0x3C)
SH1106_OLED.showText("Hello!", 0)
```

Use address `0x3C` unless your module specifies a different address. Connecting
the OLED selects big, easy-to-read text by default. There are four text rows
(0–3), and around twelve characters fit on each row. `show text` and
`show number` replace the selected line, which makes counters and messages
predictable. The `Draw` and `More` groups are optional extras for when the
basics are familiar.

## MakeCode preview

The extension includes the OLED as a visual part in MakeCode's hardware
simulator. The simulator can show the connected module and wiring; the actual
screen still needs a physical SH1106 OLED because MakeCode's standard I2C
simulator does not emulate SH1106 controller RAM.

## Compatibility notes

This is for **SH1106**, not SSD1306. The controllers look similar and commonly
use the same I2C address, but their addressing and power commands differ.

## License

MIT. The compact 5×5 font data and the beginner-oriented API are adapted from
the MIT-licensed `makecode-extensions/oled12864_i2c` project. The SH1106
initialization approach is informed by the MIT-licensed
`JordanElectronics/pxt-oled-sh1106` project.
