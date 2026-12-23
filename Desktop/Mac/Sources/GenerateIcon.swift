import AppKit

guard CommandLine.arguments.count == 3, let pixelSize = Int(CommandLine.arguments[1]) else {
    fputs("usage: GenerateIcon <pixel-size> <output.png>\n", stderr)
    exit(2)
}

let output = URL(fileURLWithPath: CommandLine.arguments[2])
guard let bitmap = NSBitmapImageRep(
    bitmapDataPlanes: nil,
    pixelsWide: pixelSize,
    pixelsHigh: pixelSize,
    bitsPerSample: 8,
    samplesPerPixel: 4,
    hasAlpha: true,
    isPlanar: false,
    colorSpaceName: .deviceRGB,
    bitmapFormat: [],
    bytesPerRow: 0,
    bitsPerPixel: 0
) else { exit(3) }

NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
NSColor(calibratedRed: 0.925, green: 0.333, blue: 0.180, alpha: 1).setFill()
NSBezierPath(rect: NSRect(x: 0, y: 0, width: pixelSize, height: pixelSize)).fill()

let inset = CGFloat(pixelSize) * 0.225
NSColor(calibratedRed: 1.0, green: 0.957, blue: 0.863, alpha: 1).setFill()
NSBezierPath(ovalIn: NSRect(x: inset, y: inset, width: CGFloat(pixelSize) - inset * 2, height: CGFloat(pixelSize) - inset * 2)).fill()

NSGraphicsContext.restoreGraphicsState()

try bitmap.representation(using: .png, properties: [:])!.write(to: output)
