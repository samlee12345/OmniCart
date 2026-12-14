import Foundation
import Vision
let input = FileHandle.standardInput.readDataToEndOfFile()
let words = VNRecognizeTextRequest()
words.recognitionLanguages = ["ko-KR","en-US"]
words.recognitionLevel = .accurate
let codes = VNDetectBarcodesRequest()
try VNImageRequestHandler(data:input).perform([words,codes])
var hits = [[String:Any]]()
func add(_ text:String, _ box:CGRect, _ code:Bool) {
 hits.append(["text":text,"x":box.midX,"y":1-box.midY,"code":code])
}
for item in words.results ?? [] {
 if let s = item.topCandidates(1).first { add(s.string,item.boundingBox,false) }
}
for item in codes.results ?? [] {
 if let s = item.payloadStringValue { add(s,item.boundingBox,true) }
}
FileHandle.standardOutput.write(try JSONSerialization.data(withJSONObject:hits))
