/**
 * Simple SH1106 OLED driver for BBC micro:bit.
 *
 * The display has 128 visible columns but 132 columns of controller RAM.
 * Most 128x64 modules therefore start their visible picture at controller
 * column 2. Keeping that detail here lets the blocks stay beginner friendly.
 */

//% color=#1B6CA8 icon="\uf26c" block="SH1106 OLED"
//% groups=['Start', 'Text', 'Draw', 'More']
namespace SH1106_OLED {
    const WIDTH = 128
    const HEIGHT = 64
    const PAGES = 8
    const DEFAULT_ADDRESS = 0x3C
    const COLUMN_OFFSET = 2

    // Five columns of five pixels, one 25-bit number for each printable ASCII
    // character (space through ~). Bits are stored column first.
    const FONT: number[] = [
        0x00000000, 0x000002e0, 0x00018060, 0x00afabea, 0x00aed6ea, 0x01991133, 0x010556aa, 0x00000060,
        0x000045c0, 0x00003a20, 0x00051140, 0x00023880, 0x00002200, 0x00021080, 0x00000100, 0x00111110,
        0x0007462e, 0x00087e40, 0x000956b9, 0x0005d629, 0x008fa54c, 0x009ad6b7, 0x008ada88, 0x00119531,
        0x00aad6aa, 0x0022b6a2, 0x00000140, 0x00002a00, 0x0008a880, 0x00052940, 0x00022a20, 0x0022d422,
        0x00e4d62e, 0x000f14be, 0x000556bf, 0x0008c62e, 0x0007463f, 0x0008d6bf, 0x000094bf, 0x00cac62e,
        0x000f909f, 0x000047f1, 0x0017c629, 0x0008a89f, 0x0008421f, 0x01f1105f, 0x01f4105f, 0x0007462e,
        0x000114bf, 0x000b6526, 0x010514bf, 0x0004d6b2, 0x0010fc21, 0x0007c20f, 0x00744107, 0x01f4111f,
        0x000d909b, 0x00117041, 0x0008ceb9, 0x0008c7e0, 0x01041041, 0x000fc620, 0x00010440, 0x01084210,
        0x00000820, 0x010f4a4c, 0x0004529f, 0x00094a4c, 0x000fd288, 0x000956ae, 0x000097c4, 0x0007d6a2,
        0x000c109f, 0x000003a0, 0x0006c200, 0x0008289f, 0x000841e0, 0x01e1105e, 0x000e085e, 0x00064a4c,
        0x0002295e, 0x000f2944, 0x0001085c, 0x00012a90, 0x010a51e0, 0x010f420e, 0x00644106, 0x01e8221e,
        0x00093192, 0x00222292, 0x00095b52, 0x0008fc80, 0x000003e0, 0x000013f1, 0x00841080, 0x0022d422
    ]

    let address = DEFAULT_ADDRESS
    let buffer = pins.createBuffer(WIDTH * PAGES)
    let largeText = true

    function command(value: number): void {
        const packet = pins.createBuffer(2)
        packet[0] = 0x00
        packet[1] = value
        pins.i2cWriteBuffer(address, packet)
    }

    function command2(first: number, second: number): void {
        const packet = pins.createBuffer(3)
        packet[0] = 0x00
        packet[1] = first
        packet[2] = second
        pins.i2cWriteBuffer(address, packet)
    }

    function setPosition(column: number, page: number): void {
        const physicalColumn = column + COLUMN_OFFSET
        command(0xB0 | (page & 0x0F))
        command(physicalColumn & 0x0F)
        command(0x10 | ((physicalColumn >> 4) & 0x0F))
    }

    function scale(): number {
        return largeText ? 2 : 1
    }

    function logicalWidth(): number {
        return WIDTH / scale()
    }

    function logicalHeight(): number {
        return HEIGHT / scale()
    }

    function setPhysicalPixel(x: number, y: number, color: number): void {
        if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) return
        const index = (y >> 3) * WIDTH + x
        const bit = 1 << (y & 7)
        if (color) buffer[index] |= bit
        else buffer[index] &= 0xFF ^ bit
    }

    function setLogicalPixel(x: number, y: number, color: number): void {
        const pixelScale = scale()
        const startX = Math.floor(x) * pixelScale
        const startY = Math.floor(y) * pixelScale
        for (let dx = 0; dx < pixelScale; dx++) {
            for (let dy = 0; dy < pixelScale; dy++) {
                setPhysicalPixel(startX + dx, startY + dy, color)
            }
        }
    }

    function drawGlyph(cellX: number, cellY: number, glyph: number, color: number): void {
        const startX = Math.floor(cellX) * 5
        const startY = Math.floor(cellY) * 8
        for (let column = 0; column < 5; column++) {
            for (let row = 0; row < 5; row++) {
                const on = (glyph & (1 << (column * 5 + row))) != 0
                // Clear the character's five-by-five cell too, so writing in
                // black is a reliable way to erase text.
                setLogicalPixel(startX + column, startY + row, on ? color : (color ? 0 : 1))
            }
        }
    }

    function clearTextLine(line: number): void {
        const startY = Math.floor(line) * 8 * scale()
        const endY = startY + 8 * scale()
        for (let y = startY; y < endY; y++) {
            for (let x = 0; x < WIDTH; x++) setPhysicalPixel(x, y, 0)
        }
    }

    /**
     * Connect to a 128x64 SH1106 OLED. Use 0x3C for most modules.
     * Connect VCC to 3V, GND to GND, SCL to pin 19 and SDA to pin 20.
     */
    //% blockId=SH1106_OLED_INIT block="connect SH1106 OLED"
    //% weight=100 blockGap=8 group="Start"
    //% parts="SH1106_OLED" trackArgs=0
    export function init(): void {
        start(DEFAULT_ADDRESS)
    }

    /** Start an OLED with a different I2C address, such as 0x3D. */
    //% blockId=SH1106_OLED_INIT_ADDRESS block="connect SH1106 OLED at address $address"
    //% address.defl=0x3C
    //% weight=60 group="More" advanced=true
    //% parts="SH1106_OLED" trackArgs=0
    export function initAtAddress(addressValue: number): void {
        start(addressValue)
    }

    function start(addressValue: number): void {
        address = addressValue
        buffer.fill(0)
        largeText = true

        command(0xAE)              // display off
        command2(0xD5, 0x80)       // clock divider
        command2(0xA8, 0x3F)       // multiplex: 64 rows
        command2(0xD3, 0x00)       // display offset
        command(0x40)              // start line 0
        command2(0xAD, 0x8B)       // SH1106 DC-DC converter on
        command(0xA1)              // segment remap
        command(0xC8)              // scan from COM63 to COM0
        command2(0xDA, 0x12)       // common pins for 128x64
        command2(0x81, 0x80)       // contrast
        command2(0xD9, 0x22)       // pre-charge period
        command2(0xDB, 0x35)       // VCOM deselect level
        command(0xA4)              // resume RAM display
        command(0xA6)              // normal (not inverted)
        command(0xAF)              // display on
        draw()
    }

    /** Clear everything from the OLED. */
    //% blockId=SH1106_OLED_CLEAR block="clear OLED"
    //% weight=95 blockGap=8 group="Start"
    //% parts="SH1106_OLED" trackArgs=0
    export function clear(): void {
        buffer.fill(0)
        draw()
    }

    /** Show text on one line, replacing anything already on that line. */
    //% blockId=SH1106_OLED_SHOW_TEXT_LINE block="show text $text on line $line"
    //% text.defl="Hello!" line.min=0 line.max=3
    //% weight=90 blockGap=8 group="Text"
    //% parts="SH1106_OLED" trackArgs=0
    export function showText(text: string, line: number): void {
        clearTextLine(line)
        showString(text, 0, line)
        console.log("OLED line " + line + ": " + text)
    }

    /** Show a number on one line, replacing anything already on that line. */
    //% blockId=SH1106_OLED_SHOW_NUMBER_LINE block="show number $number on line $line"
    //% line.min=0 line.max=3
    //% weight=89 blockGap=8 group="Text"
    //% parts="SH1106_OLED" trackArgs=0
    export function showNumberOnLine(number: number, line: number): void {
        showText(number.toString(), line)
    }

    /** Show text at a text position. x is 0-12 and y is 0-3. */
    //% blockId=SH1106_OLED_SHOW_STRING block="show text $text at x $x y $y"
    //% text.defl="Hello!" x.min=0 x.max=12 y.min=0 y.max=3
    //% weight=88 blockGap=8 group="Text" advanced=true
    //% parts="SH1106_OLED" trackArgs=0
    export function showString(text: string, x: number, y: number): void {
        for (let i = 0; i < text.length; i++) {
            const code = text.charCodeAt(i)
            const glyph = code >= 32 && code <= 126 ? FONT[code - 32] : FONT[0]
            drawGlyph(x + i, y, glyph, 1)
        }
        draw()
    }

    /** Show a number at a text position. */
    //% blockId=SH1106_OLED_SHOW_NUMBER block="show number $number at x $x y $y"
    //% x.min=0 x.max=12 y.min=0 y.max=3
    //% weight=87 blockGap=8 group="Text" advanced=true
    //% parts="SH1106_OLED" trackArgs=0
    export function showNumber(number: number, x: number, y: number): void {
        showString(number.toString(), x, y)
    }

    /** Set one dot. The default large-dot mode has coordinates 0-63 by 0-31. */
    //% blockId=SH1106_OLED_PIXEL block="set dot x $x y $y to $color"
    //% color.defl=1 x.min=0 x.max=63 y.min=0 y.max=31
    //% weight=80 group="Draw" advanced=true
    //% parts="SH1106_OLED" trackArgs=0
    export function pixel(x: number, y: number, color: number = 1): void {
        setLogicalPixel(x, y, color)
        draw()
    }

    /** Draw a horizontal line. */
    //% blockId=SH1106_OLED_HLINE block="draw horizontal line x $x y $y length $length"
    //% weight=79 group="Draw" advanced=true
    //% parts="SH1106_OLED" trackArgs=0
    export function hline(x: number, y: number, length: number): void {
        for (let i = 0; i < length; i++) setLogicalPixel(x + i, y, 1)
        draw()
    }

    /** Draw a vertical line. */
    //% blockId=SH1106_OLED_VLINE block="draw vertical line x $x y $y length $length"
    //% weight=78 group="Draw" advanced=true
    //% parts="SH1106_OLED" trackArgs=0
    export function vline(x: number, y: number, length: number): void {
        for (let i = 0; i < length; i++) setLogicalPixel(x, y + i, 1)
        draw()
    }

    /** Draw a rectangle outline. */
    //% blockId=SH1106_OLED_RECT block="draw rectangle x $x y $y width $width height $height"
    //% weight=77 group="Draw" advanced=true
    //% parts="SH1106_OLED" trackArgs=0
    export function rect(x: number, y: number, width: number, height: number): void {
        if (width <= 0 || height <= 0) return
        for (let i = 0; i < width; i++) {
            setLogicalPixel(x + i, y, 1)
            setLogicalPixel(x + i, y + height - 1, 1)
        }
        for (let i = 1; i < height - 1; i++) {
            setLogicalPixel(x, y + i, 1)
            setLogicalPixel(x + width - 1, y + i, 1)
        }
        draw()
    }

    /** Switch between big, easy-to-read dots and full 128x64 resolution. */
    //% blockId=SH1106_OLED_LARGE_TEXT block="use large text $enabled"
    //% enabled.defl=true
    //% weight=70 group="More" advanced=true
    //% parts="SH1106_OLED" trackArgs=0
    export function setLargeText(enabled: boolean = true): void {
        largeText = enabled
    }

    /** Change the OLED brightness from 0 (dim) to 255 (bright). */
    //% blockId=SH1106_OLED_CONTRAST block="set OLED brightness $brightness"
    //% brightness.min=0 brightness.max=255 brightness.defl=128
    //% weight=69 group="More" advanced=true
    //% parts="SH1106_OLED" trackArgs=0
    export function setBrightness(brightness: number): void {
        command2(0x81, Math.max(0, Math.min(255, Math.floor(brightness))))
    }

    /** Send the picture in memory to the OLED. Normally blocks do this for you. */
    //% blockId=SH1106_OLED_DRAW block="refresh OLED"
    //% weight=68 group="More" advanced=true
    //% parts="SH1106_OLED" trackArgs=0
    export function draw(): void {
        for (let page = 0; page < PAGES; page++) {
            setPosition(0, page)
            const data = pins.createBuffer(WIDTH + 1)
            data[0] = 0x40
            for (let column = 0; column < WIDTH; column++) {
                data[column + 1] = buffer[page * WIDTH + column]
            }
            pins.i2cWriteBuffer(address, data)
        }
    }
}
