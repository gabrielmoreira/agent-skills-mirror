// macOS CLI rasterizer. No navigation, remote URLs or existing browser profiles.
import AppKit
import WebKit
let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let dir = URL(fileURLWithPath: CommandLine.arguments[1],isDirectory:true)
let conf = WKWebViewConfiguration()
conf.websiteDataStore = .nonPersistent()
let view=WKWebView(frame:NSRect(x:0,y:0,width:20,height:20),configuration:conf)
func convert(_ index:Int){
 if index==3 { exit(0) }
 let name=["A","B","C"][index]
 guard let source=try? Data(contentsOf:dir.appendingPathComponent(name+".svg")) else {print("Missing SVG");exit(2)}
 view.callAsyncJavaScript("""
 const img=new Image()
 img.src='data:image/svg+xml;base64,'+payload
 await img.decode()
 const cv=document.createElement('canvas')
 cv.width=img.naturalWidth;cv.height=img.naturalHeight
 cv.getContext('2d').drawImage(img,0,0)
 return cv.toDataURL('image/jpeg',0.94).split(',')[1]
 """,arguments:["payload":source.base64EncodedString()],in:nil,in:.page){result in
 guard case let .success(output)=result, let text=output as? String, let jpg=Data(base64Encoded:text) else {print("Could not export \(name).jpg");exit(3)}
 do{try jpg.write(to:dir.appendingPathComponent(name+".jpg"),options:.withoutOverwriting)}catch{print("Output file unavailable");exit(4)}
 convert(index+1)
 }
}
class Delegate:NSObject, WKNavigationDelegate {
 func webView(_ view:WKWebView,didFinish navigation:WKNavigation!) { convert(0) }
}
let delegate=Delegate()
view.navigationDelegate=delegate
view.loadHTMLString("<!doctype html><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none';img-src data:\">",baseURL:nil)
DispatchQueue.main.asyncAfter(deadline:.now()+45){print("Export timed out");exit(5)}
app.run()
