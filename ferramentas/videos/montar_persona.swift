// Monta o vídeo de persona (cena de IA + telas reais do app + cartão final). Base: montar_dark.swift.
// Uso: swift montar_persona.swift rafaela|diego
// (base do vídeo "dark" do FitCulinary: telas reais do app num celular sobre fundo escuro, legenda e narração.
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


let modo = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "rafaela"
let videos = "/Users/macbook/Downloads/nutriflow/rascunhos/videos/"
struct Legenda { let de: Double; let ate: Double; let texto: String }
let clipeNome: String, legendasCena: [Legenda], vozFinal: String, textosFinal: [String], caminhoRolagem: (Double) -> Double
if modo == "diego" {
  clipeNome = "diego-veo-1.mp4"
  legendasCena = [Legenda(de: 0.3, ate: 3.0, texto: "Plantão de 12 horas."), Legenda(de: 3.0, ate: 7.9, texto: "Chego em casa e o jantar já está pronto.")]
  vozFinal = "d1"
  textosFinal = ["O segredo? No domingo, o FitCulinary planejou a semana inteira:", "café, almoço, lanche e jantar de cada dia, e a lista de compras pronta."]
  caminhoRolagem = { u in u < 0.55 ? entre(5060, 5950, u / 0.55) : entre(2420, 2950, (u - 0.55) / 0.45) }
} else {
  clipeNome = "rafaela-v2.mp4"
  legendasCena = [Legenda(de: 0.2, ate: 3.0, texto: "Cinco e meia da manhã. Treino às seis."), Legenda(de: 3.0, ate: 8.0, texto: "E o almoço? Já está pronto. O da semana inteira."), Legenda(de: 8.0, ate: 12.3, texto: "Um domingo com o FitCulinary e a semana fica resolvida.")]
  vozFinal = "r1"
  textosFinal = ["No FitCulinary, a semana já vem pronta: café, almoço, lanche e jantar,", "com o roteiro do domingo e a lista de compras por seção do mercado."]
  caminhoRolagem = { u in u < 0.5 ? entre(5060, 5950, u / 0.5) : (u < 0.68 ? entre(440, 700, (u - 0.5) / 0.18) : entre(2420, 2950, (u - 0.68) / 0.32)) }
}
func duracao(_ caminho: String) -> Double { CMTimeGetSeconds(AVURLAsset(url: URL(fileURLWithPath: caminho)).duration) }
let clipeURL = URL(fileURLWithPath: videos + clipeNome)
let durClipe = duracao(videos + clipeNome)
let durVozF = duracao(pasta + "voz/\(vozFinal).aiff"), durFim = duracao(pasta + "voz/fim.aiff")
let iniTelas = durClipe, iniVozF = durClipe + 0.25
let iniFim = iniVozF + durVozF + 0.35
let total = iniFim + durFim + 1.2

// Leitor dos quadros da cena
let clipe = AVURLAsset(url: clipeURL)
let leitor = try! AVAssetReader(asset: clipe)
let saidaV = AVAssetReaderTrackOutput(track: clipe.tracks(withMediaType: .video)[0], outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
leitor.add(saidaV); leitor.startReading()
var quadroAtual: CGImage? = nil, proximo: (CGImage, Double)? = nil
func imagemDe(_ sb: CMSampleBuffer) -> (CGImage, Double) {
  let pb = CMSampleBufferGetImageBuffer(sb)!
  CVPixelBufferLockBaseAddress(pb, .readOnly)
  let c = CGContext(data: CVPixelBufferGetBaseAddress(pb), width: CVPixelBufferGetWidth(pb), height: CVPixelBufferGetHeight(pb), bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(pb), space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
  let img = c.makeImage()!
  CVPixelBufferUnlockBaseAddress(pb, .readOnly)
  return (img, CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(sb)))
}
func quadroDaCena(_ s: Double) -> CGImage? {
  while true {
    if proximo == nil { if let sb = saidaV.copyNextSampleBuffer() { proximo = imagemDe(sb) } else { return quadroAtual } }
    if proximo!.1 <= s + 0.0001 { quadroAtual = proximo!.0; proximo = nil } else { return quadroAtual }
  }
}
func legendaSobreVideo(_ ctx: CGContext, _ texto: String) {
  ctx.saveGState()
  ctx.setShadow(offset: CGSize(width: 0, height: -3), blur: 14, color: cor(0x000000, 0.95))
  desenharTexto(ctx, texto, caixa: CGRect(x: 70, y: 430, width: CGFloat(W) - 140, height: 260), tamanho: 60, corTexto: .white)
  ctx.restoreGState()
}
func cartaoFinal(_ ctx: CGContext, _ u: Double) {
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
  desenharTexto(ctx, "Cena criada com IA. Telas reais do app.", caixa: CGRect(x: 70, y: 80, width: CGFloat(W) - 140, height: 60), tamanho: 28, corTexto: NSColor(white: 1, alpha: 0.6), peso: .regular)
}
func quadro(_ ctx: CGContext, _ s: Double) {
  if s < iniTelas {
    ctx.setFillColor(cor(0x000000)); ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
    if let img = quadroDaCena(s) { ctx.interpolationQuality = .high; ctx.draw(img, in: CGRect(x: 0, y: 0, width: W, height: H)) }
    for l in legendasCena where s >= l.de && s < l.ate { legendaSobreVideo(ctx, l.texto) }
    return
  }
  fundo(ctx)
  if s < iniFim {
    let u = (s - iniTelas) / (iniFim - iniTelas)
    desenharCelular(ctx, img: telas["cardapio"]!, rolagem: caminhoRolagem(u), deslocY: -CGFloat(1 - suave((s - iniTelas) / 0.35)) * 200)
    legenda(ctx, u < 0.5 ? textosFinal[0] : textosFinal[1])
  } else {
    cartaoFinal(ctx, (s - iniFim) / 1.0)
  }
}

let semSom = URL(fileURLWithPath: pasta + "sem-som-\(modo).mp4")
let final = URL(fileURLWithPath: videos + "fitculinary-\(modo)-final.mp4")
try? FileManager.default.removeItem(at: semSom); try? FileManager.default.removeItem(at: final)
let escritor = try! AVAssetWriter(outputURL: semSom, fileType: .mp4)
let entrada = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H, AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 12_000_000]])
let adaptador = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: entrada, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H])
escritor.add(entrada); escritor.startWriting(); escritor.startSession(atSourceTime: .zero)
for f in 0..<Int(total * Double(FPS)) {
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

let comp = AVMutableComposition()
let vAsset = AVURLAsset(url: semSom)
let vTrilha = comp.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)!
try! vTrilha.insertTimeRange(CMTimeRange(start: .zero, duration: vAsset.duration), of: vAsset.tracks(withMediaType: .video)[0], at: .zero)
let aCena = comp.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)!
if let somCena = clipe.tracks(withMediaType: .audio).first {
  try! aCena.insertTimeRange(CMTimeRange(start: .zero, duration: clipe.duration), of: somCena, at: .zero)
}
let aVoz = comp.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)!
for (nome, ini) in [(vozFinal, iniVozF), ("fim", iniFim)] {
  let a = AVURLAsset(url: URL(fileURLWithPath: pasta + "voz/\(nome).aiff"))
  try! aVoz.insertTimeRange(CMTimeRange(start: .zero, duration: a.duration), of: a.tracks(withMediaType: .audio)[0], at: CMTime(seconds: ini, preferredTimescale: 600))
}
let exp = AVAssetExportSession(asset: comp, presetName: AVAssetExportPresetHighestQuality)!
exp.outputURL = final; exp.outputFileType = .mp4
exp.exportAsynchronously { fim.signal() }; fim.wait()
print("final", modo, total, exp.status.rawValue, exp.error as Any)
