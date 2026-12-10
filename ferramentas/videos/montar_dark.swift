// Monta o vídeo "dark" do FitCulinary: telas reais do app num celular sobre fundo escuro, legenda e narração.
import AVFoundation
import AppKit
import CoreText

let pasta = "/Users/macbook/Downloads/nutriflow/rascunhos/videos/dark/"
let W = 1080, H = 1920, FPS: Int32 = 30
let DPR: CGFloat = 3

func carregar(_ nome: String) -> CGImage {
  let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: pasta + nome) as CFURL, nil)!
  return CGImageSourceCreateImageAtIndex(src, 0, nil)!
}
let telas = ["inicio": carregar("1-inicio.png"), "filtro": carregar("2-filtro10.png"),
             "receita": carregar("3-receita.png"), "cardapio": carregar("4-cardapio.png")]
let logo = telas["inicio"]!.cropping(to: CGRect(x: 40, y: 20, width: 580, height: 150))!

// Narração: duração de cada trecho
let falas = [
  "Abre a geladeira e não sabe o que fazer? Olha isso.",
  "Esse é o FitCulinary: receitas saudáveis para o café, o almoço, o lanche e o pós-treino.",
  "Tem só 10 minutos? Um toque e aparecem só as receitas rápidas.",
  "Cada receita mostra os ingredientes, o passo a passo e o tempo certinho.",
  "E com o Cardápio Semanal, a semana já vem pronta: café, almoço, lanche e jantar,",
  "o roteiro para adiantar tudo no domingo e a lista de compras separada por seção do mercado.",
  "1 ano de acesso por R$ 37. Acesse fitculinary.com.br",
]
var durVoz: [Double] = []
for i in 1...6 {
  let a = AVURLAsset(url: URL(fileURLWithPath: pasta + "voz/\(i).aiff"))
  durVoz.append(CMTimeGetSeconds(a.duration))
}
let folga = 0.35
var inicioCena: [Double] = []
var t = 0.0
for d in durVoz { inicioCena.append(t); t += d + folga }
let total = t + 1.2  // segura o cartão final

// Cores
func cor(_ hex: Int, _ a: CGFloat = 1) -> CGColor {
  CGColor(red: CGFloat((hex >> 16) & 255) / 255, green: CGFloat((hex >> 8) & 255) / 255, blue: CGFloat(hex & 255) / 255, alpha: a)
}
func suave(_ x: Double) -> Double { let c = min(max(x, 0), 1); return c * c * (3 - 2 * c) }
func entre(_ a: Double, _ b: Double, _ u: Double) -> Double { a + (b - a) * suave(u) }

// Texto
func desenharTexto(_ ctx: CGContext, _ texto: String, caixa: CGRect, tamanho: CGFloat, corTexto: NSColor, peso: NSFont.Weight = .heavy, centro: Bool = true) {
  let fonte = NSFont.systemFont(ofSize: tamanho, weight: peso)
  let par = NSMutableParagraphStyle(); par.alignment = centro ? .center : .left; par.lineSpacing = 4
  let attr = NSAttributedString(string: texto, attributes: [.font: fonte, .foregroundColor: corTexto, .paragraphStyle: par])
  let fs = CTFramesetterCreateWithAttributedString(attr)
  let caminho = CGPath(rect: caixa, transform: nil)
  let quadro = CTFramesetterCreateFrame(fs, CFRange(location: 0, length: 0), caminho, nil)
  CTFrameDraw(quadro, ctx)
}

// Celular: tela (largura em px do vídeo) mostrando a imagem a partir do deslocamento (em px CSS)
let telaL: CGFloat = 720, telaA: CGFloat = 720 * 844 / 390
let telaX = (CGFloat(W) - telaL) / 2
let telaYbase: CGFloat = 60  // a partir de baixo (coordenadas do CoreGraphics)
func desenharCelular(_ ctx: CGContext, img: CGImage, rolagem: Double, deslocY: CGFloat = 0, toque: CGPoint? = nil, toqueForca: Double = 0) {
  let y0 = telaYbase + deslocY
  let moldura = CGRect(x: telaX - 22, y: y0 - 22, width: telaL + 44, height: telaA + 44)
  ctx.saveGState()
  ctx.setShadow(offset: CGSize(width: 0, height: -10), blur: 60, color: cor(0x000000, 0.8))
  ctx.addPath(CGPath(roundedRect: moldura, cornerWidth: 88, cornerHeight: 88, transform: nil))
  ctx.setFillColor(cor(0x1b1b1d)); ctx.fillPath()
  ctx.restoreGState()
  ctx.addPath(CGPath(roundedRect: moldura.insetBy(dx: 3, dy: 3), cornerWidth: 85, cornerHeight: 85, transform: nil))
  ctx.setStrokeColor(cor(0x3a3a3e)); ctx.setLineWidth(3); ctx.strokePath()
  let tela = CGRect(x: telaX, y: y0, width: telaL, height: telaA)
  ctx.saveGState()
  ctx.addPath(CGPath(roundedRect: tela, cornerWidth: 66, cornerHeight: 66, transform: nil)); ctx.clip()
  ctx.setFillColor(cor(0xffffff)); ctx.fill(tela)
  // recorte da página: largura 390 css, altura 844 css a partir de 'rolagem'
  let maxRol = Double(CGFloat(img.height) / DPR - 844)
  let r = min(max(rolagem, 0), maxRol)
  let recorte = CGRect(x: 0, y: CGFloat(r) * DPR, width: 390 * DPR, height: 844 * DPR)
  if let pedaco = img.cropping(to: recorte) { ctx.interpolationQuality = .high; ctx.draw(pedaco, in: tela) }
  if let p = toque, toqueForca > 0 {
    let esc = telaL / 390
    let cx = telaX + p.x * esc, cy = y0 + telaA - (p.y - CGFloat(r)) * esc
    let raio = 34 + 30 * CGFloat(toqueForca)
    ctx.setFillColor(cor(0xffffff, 0.55 * (1 - toqueForca * 0.6)))
    ctx.fillEllipse(in: CGRect(x: cx - raio, y: cy - raio, width: raio * 2, height: raio * 2))
    ctx.setStrokeColor(cor(0x1d1512, 0.5)); ctx.setLineWidth(4)
    ctx.strokeEllipse(in: CGRect(x: cx - raio, y: cy - raio, width: raio * 2, height: raio * 2))
  }
  ctx.restoreGState()
  // ilha da câmera
  ctx.addPath(CGPath(roundedRect: CGRect(x: CGFloat(W) / 2 - 70, y: y0 + telaA - 44, width: 140, height: 34), cornerWidth: 17, cornerHeight: 17, transform: nil))
  ctx.setFillColor(cor(0x000000)); ctx.fillPath()
}

func fundo(_ ctx: CGContext) {
  let grad = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: [cor(0x0b1a10), cor(0x050505)] as CFArray, locations: [0, 1])!
  ctx.drawLinearGradient(grad, start: CGPoint(x: 0, y: CGFloat(H)), end: CGPoint(x: 0, y: 0), options: [])
}

func legenda(_ ctx: CGContext, _ texto: String, alfa: CGFloat = 1) {
  desenharTexto(ctx, texto, caixa: CGRect(x: 70, y: CGFloat(H) - 330, width: CGFloat(W) - 140, height: 290), tamanho: 54, corTexto: NSColor(white: 1, alpha: alfa))
}

// Desenha um quadro no instante s
func quadro(_ ctx: CGContext, _ s: Double) {
  fundo(ctx)
  var cena = 0
  for (i, c) in inicioCena.enumerated() where s >= c { cena = i }
  if s >= inicioCena[5] { cena = 5 }
  let u = (s - inicioCena[cena]) / (durVoz[cena] + folga)
  let topo = telaYbase + telaA + 22  // limite de cima do celular
  _ = topo
  switch cena {
  case 0:
    // gancho: texto grande no meio, celular sobe de baixo na segunda metade
    let sobe = suave((u - 0.45) / 0.55)
    desenharCelular(ctx, img: telas["inicio"]!, rolagem: 0, deslocY: -telaA * CGFloat(1 - sobe) - 80 * CGFloat(1 - sobe))
    desenharTexto(ctx, "Abre a geladeira e não sabe o que fazer?", caixa: CGRect(x: 80, y: CGFloat(H) - 330 - CGFloat(1 - sobe) * 500, width: CGFloat(W) - 160, height: 290), tamanho: 66, corTexto: .white)
  case 1:
    desenharCelular(ctx, img: telas["inicio"]!, rolagem: entre(0, 1500, (u - 0.1) / 0.85))
    legenda(ctx, falas[1])
  case 2:
    let chip = CGPoint(x: 234.5, y: 513.8)
    let rolBase = 300.0
    if u < 0.42 {
      desenharCelular(ctx, img: telas["inicio"]!, rolagem: entre(0, rolBase, u / 0.25), toque: chip, toqueForca: u > 0.28 ? (u - 0.28) / 0.14 : 0)
    } else {
      desenharCelular(ctx, img: telas["filtro"]!, rolagem: entre(rolBase, 1500, (u - 0.5) / 0.5))
    }
    legenda(ctx, falas[2])
  case 3:
    desenharCelular(ctx, img: telas["receita"]!, rolagem: entre(0, 1250, (u - 0.08) / 0.9))
    legenda(ctx, falas[3])
  case 4:
    let r: Double
    if u < 0.12 { r = 0 }
    else if u < 0.35 { r = entre(0, 440, (u - 0.12) / 0.23) }
    else if u < 0.5 { r = 440 }
    else if u < 0.78 { r = entre(440, 2420, (u - 0.5) / 0.28) }
    else { r = entre(2420, 2950, (u - 0.78) / 0.22) }
    desenharCelular(ctx, img: telas["cardapio"]!, rolagem: r)
    legenda(ctx, u < 0.45 ? falas[4] : falas[5])
  default:
    // cartão final
    let a = CGFloat(suave(u / 0.25))
    ctx.saveGState(); ctx.setAlpha(a)
    let cartao = CGRect(x: 90, y: 700, width: CGFloat(W) - 180, height: 620)
    ctx.addPath(CGPath(roundedRect: cartao, cornerWidth: 60, cornerHeight: 60, transform: nil))
    ctx.setFillColor(cor(0xffffff)); ctx.fillPath()
    let lw: CGFloat = 680, lh = lw * 150 / 580
    ctx.draw(logo, in: CGRect(x: (CGFloat(W) - lw) / 2, y: 1080, width: lw, height: lh))
    desenharTexto(ctx, "Receitas saudáveis + Cardápio Semanal", caixa: CGRect(x: 140, y: 930, width: CGFloat(W) - 280, height: 140), tamanho: 46, corTexto: NSColor(red: 0.11, green: 0.08, blue: 0.07, alpha: 1), peso: .bold)
    ctx.addPath(CGPath(roundedRect: CGRect(x: 190, y: 760, width: CGFloat(W) - 380, height: 130), cornerWidth: 65, cornerHeight: 65, transform: nil))
    ctx.setFillColor(cor(0x17803d)); ctx.fillPath()
    desenharTexto(ctx, "fitculinary.com.br", caixa: CGRect(x: 190, y: 760, width: CGFloat(W) - 380, height: 105), tamanho: 52, corTexto: .white)
    desenharTexto(ctx, "1 ano de acesso por R$ 37", caixa: CGRect(x: 70, y: 420, width: CGFloat(W) - 140, height: 200), tamanho: 66, corTexto: NSColor(red: 1, green: 0.69, blue: 0, alpha: 1))
    ctx.restoreGState()
  }
}

// Escreve o vídeo sem som
let semSom = URL(fileURLWithPath: pasta + "sem-som.mp4")
let final = URL(fileURLWithPath: "/Users/macbook/Downloads/nutriflow/rascunhos/videos/fitculinary-dark-v1.mp4")
try? FileManager.default.removeItem(at: semSom); try? FileManager.default.removeItem(at: final)
let escritor = try! AVAssetWriter(outputURL: semSom, fileType: .mp4)
let entrada = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
  AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 10_000_000]])
let adaptador = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: entrada, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H])
escritor.add(entrada); escritor.startWriting(); escritor.startSession(atSourceTime: .zero)
let nQuadros = Int(total * Double(FPS))
for f in 0..<nQuadros {
  while !entrada.isReadyForMoreMediaData { usleep(2000) }
  var pb: CVPixelBuffer?
  CVPixelBufferPoolCreatePixelBuffer(nil, adaptador.pixelBufferPool!, &pb)
  CVPixelBufferLockBaseAddress(pb!, [])
  let ctx = CGContext(data: CVPixelBufferGetBaseAddress(pb!), width: W, height: H, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(pb!), space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue)!
  quadro(ctx, Double(f) / Double(FPS))
  CVPixelBufferUnlockBaseAddress(pb!, [])
  adaptador.append(pb!, withPresentationTime: CMTime(value: CMTimeValue(f), timescale: FPS))
}
entrada.markAsFinished()
let fim = DispatchSemaphore(value: 0)
escritor.finishWriting { fim.signal() }; fim.wait()
print("video sem som ok", total)

// Junta a narração
let comp = AVMutableComposition()
let vAsset = AVURLAsset(url: semSom)
let vTrilha = comp.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)!
try! vTrilha.insertTimeRange(CMTimeRange(start: .zero, duration: vAsset.duration), of: vAsset.tracks(withMediaType: .video)[0], at: .zero)
let aTrilha = comp.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)!
for i in 0..<6 {
  let a = AVURLAsset(url: URL(fileURLWithPath: pasta + "voz/\(i + 1).aiff"))
  try! aTrilha.insertTimeRange(CMTimeRange(start: .zero, duration: a.duration), of: a.tracks(withMediaType: .audio)[0], at: CMTime(seconds: inicioCena[i], preferredTimescale: 600))
}
let exp = AVAssetExportSession(asset: comp, presetName: AVAssetExportPresetHighestQuality)!
exp.outputURL = final; exp.outputFileType = .mp4
exp.exportAsynchronously { fim.signal() }; fim.wait()
print("final", exp.status.rawValue, exp.error as Any)
