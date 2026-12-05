// Reads a photo on the iPhone (1.2, table №9): the text lines (Apple Vision, the same engine as
// Live Text in Photos) and the dates in them (NSDataDetector). No network, no keys.
// What to suggest (the due date, the amount) is decided in JavaScript: src/model/scan.ts.
// Kept small on purpose: it cannot be compiled outside Xcode, so the first Codemagic log checks it.
import ExpoModulesCore
import Foundation
import Vision

public final class SnapdoVisionModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SnapdoVision")

    // path: a file:// URL or a plain path of an image. languages: e.g. ["ru-RU", "en-US"].
    // Returns { lines: [String], dates: [{ at: ms since 1970, text: String, line: Int }] }.
    // Any problem → empty result: adding the photo task must never fail because of this.
    AsyncFunction("read") { (path: String, languages: [String]) -> [String: Any] in
      let url = path.hasPrefix("file://") ? (URL(string: path) ?? URL(fileURLWithPath: path)) : URL(fileURLWithPath: path)
      guard FileManager.default.fileExists(atPath: url.path) else {
        return ["lines": [String](), "dates": [[String: Any]]()]
      }
      let lines = SnapdoVisionModule.readLines(url, languages: languages)
      return ["lines": lines, "dates": SnapdoVisionModule.findDates(lines)]
    }
  }

  private static func readLines(_ url: URL, languages: [String]) -> [String] {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.usesLanguageCorrection = true
    if let supported = try? request.supportedRecognitionLanguages() {
      let wanted = languages.filter { supported.contains($0) }
      if !wanted.isEmpty { request.recognitionLanguages = wanted }
    }
    // The URL handler reads the photo's orientation itself.
    let handler = VNImageRequestHandler(url: url, options: [:])
    do {
      try handler.perform([request])
    } catch {
      return []
    }
    let observations = request.results ?? []
    return observations.compactMap { $0.topCandidates(1).first?.string }
  }

  private static func findDates(_ lines: [String]) -> [[String: Any]] {
    guard let detector = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.date.rawValue) else { return [] }
    var out: [[String: Any]] = []
    for (index, line) in lines.enumerated() {
      let range = NSRange(line.startIndex..<line.endIndex, in: line)
      for match in detector.matches(in: line, options: [], range: range) {
        guard let date = match.date, let found = Range(match.range, in: line) else { continue }
        out.append(["at": date.timeIntervalSince1970 * 1000, "text": String(line[found]), "line": index])
      }
    }
    return out
  }
}
