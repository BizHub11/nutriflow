import AVFoundation
import AppKit
let url = URL(fileURLWithPath: CommandLine.arguments[1])
let asset = AVURLAsset(url: url)
let gen = AVAssetImageGenerator(asset: asset)
gen.appliesPreferredTrackTransform = true
gen.requestedTimeToleranceBefore = .zero; gen.requestedTimeToleranceAfter = .zero
print("duracao", CMTimeGetSeconds(asset.duration))
for t in CommandLine.arguments[3...] {
  let time = CMTime(seconds: Double(t)!, preferredTimescale: 600)
  let img = try! gen.copyCGImage(at: time, actualTime: nil)
  let rep = NSBitmapImageRep(cgImage: img)
  let data = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.8])!
  try! data.write(to: URL(fileURLWithPath: "\(CommandLine.arguments[2])-\(t).jpg"))
  print(t, img.width, img.height)
}
