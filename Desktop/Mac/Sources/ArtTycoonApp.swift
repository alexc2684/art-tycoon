import AppKit
import UniformTypeIdentifiers
import WebKit

private let gameScheme = "arttycoon"
private let gameHost = "game"

/// Serves only the bundled game directory. Nothing in this handler can reach the network.
final class LocalGameSchemeHandler: NSObject, WKURLSchemeHandler {
    private let root: URL
    private let rootPath: String

    init(root: URL) {
        self.root = root.standardizedFileURL
        self.rootPath = root.standardizedFileURL.path
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let requestURL = urlSchemeTask.request.url,
              requestURL.scheme == gameScheme,
              requestURL.host == gameHost else {
            finish(urlSchemeTask, url: urlSchemeTask.request.url, status: 403, body: Data("Forbidden".utf8))
            return
        }

        let decodedPath = requestURL.path.removingPercentEncoding ?? requestURL.path
        var relativePath = decodedPath.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        if relativePath.isEmpty { relativePath = "index.html" }

        let candidate = root.appendingPathComponent(relativePath).standardizedFileURL
        guard candidate.path == rootPath || candidate.path.hasPrefix(rootPath + "/") else {
            finish(urlSchemeTask, url: requestURL, status: 403, body: Data("Forbidden".utf8))
            return
        }

        var isDirectory: ObjCBool = false
        guard FileManager.default.fileExists(atPath: candidate.path, isDirectory: &isDirectory), !isDirectory.boolValue else {
            finish(urlSchemeTask, url: requestURL, status: 404, body: Data("Not found".utf8))
            return
        }

        do {
            let data = try Data(contentsOf: candidate, options: [.mappedIfSafe])
            let response = URLResponse(
                url: requestURL,
                mimeType: mimeType(for: candidate),
                expectedContentLength: data.count,
                textEncodingName: isTextFile(candidate) ? "utf-8" : nil
            )
            urlSchemeTask.didReceive(response)
            urlSchemeTask.didReceive(data)
            urlSchemeTask.didFinish()
        } catch {
            finish(urlSchemeTask, url: requestURL, status: 500, body: Data("Unable to read resource".utf8))
        }
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}

    private func finish(_ task: WKURLSchemeTask, url: URL?, status: Int, body: Data) {
        guard let url else {
            task.didFailWithError(NSError(domain: "ArtTycoon", code: status))
            return
        }
        let response = HTTPURLResponse(
            url: url,
            statusCode: status,
            httpVersion: "HTTP/1.1",
            headerFields: ["Content-Type": "text/plain; charset=utf-8"]
        )!
        task.didReceive(response)
        task.didReceive(body)
        task.didFinish()
    }

    private func mimeType(for url: URL) -> String {
        if let type = UTType(filenameExtension: url.pathExtension), let mime = type.preferredMIMEType {
            return mime
        }
        return "application/octet-stream"
    }

    private func isTextFile(_ url: URL) -> Bool {
        ["html", "htm", "css", "js", "json", "svg", "txt"].contains(url.pathExtension.lowercased())
    }
}

/// Optional local voice service. The bundled game only receives a validated
/// dialogue result. Credentials are never passed through the WebKit bridge.
final class GalleryVoice: NSObject, WKScriptMessageHandlerWithReply {
    private var recent = [Date]()
    private let node: URL
    private let script: URL
    private let settings: [String:String]
    override init() {
        node = ["/opt/homebrew/bin/node", "/usr/local/bin/node"].map { URL(fileURLWithPath: $0) }
            .first { FileManager.default.isExecutableFile(atPath: $0.path) } ?? URL(fileURLWithPath: "/usr/local/bin/node")
        script = Bundle.main.resourceURL!.appendingPathComponent("Dialogue/server/mac-dialogue.cjs")
        var env = ["HOME": NSHomeDirectory(), "PATH": "/usr/bin:/bin:/opt/homebrew/bin:/usr/local/bin"]
        let supplied = ProcessInfo.processInfo.environment
        if let key = supplied["OPENAI_API_KEY"] { env["OPENAI_API_KEY"] = key }
        if let file = supplied["OPENAI_KEY_FILE"] { env["OPENAI_KEY_FILE"] = file }
        else {
            let config = Bundle.main.bundleURL.deletingLastPathComponent().appendingPathComponent(".alder-key-location")
            if let file = try? String(contentsOf: config, encoding: .utf8).trimmingCharacters(in: .whitespacesAndNewlines),
                file.hasPrefix(NSHomeDirectory() + "/") { env["OPENAI_KEY_FILE"] = file }
        }
        settings = env
        super.init()
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        let frame = message.frameInfo
        let now = Date()
        recent = recent.filter { now.timeIntervalSince($0) < 60 }
        guard frame.isMainFrame, frame.request.url?.scheme == gameScheme, frame.request.url?.host == gameHost,
              frame.request.url?.path == "/index.html", recent.count < 20,
              JSONSerialization.isValidJSONObject(message.body),
              let packet = try? JSONSerialization.data(withJSONObject: message.body), packet.count <= 16000
        else { replyHandler(["fallback":true],nil); return }
        recent.append(now)
        let proc = Process(), output = Pipe(), input = Pipe()
        proc.executableURL = node
        proc.arguments = [script.path]
        proc.environment = settings
        proc.standardInput = input
        proc.standardOutput = output
        proc.standardError = FileHandle.nullDevice
        DispatchQueue.global(qos: .userInitiated).async {
            var response: Any = ["fallback":true]
            do {
                try proc.run()
                try input.fileHandleForWriting.write(contentsOf: packet)
                try input.fileHandleForWriting.close()
                let bytes = output.fileHandleForReading.readDataToEndOfFile()
                proc.waitUntilExit()
                if proc.terminationStatus == 0 { response = try JSONSerialization.jsonObject(with: bytes) }
            } catch { if proc.isRunning { proc.terminate() } }
            let delivered = response
            DispatchQueue.main.async { replyHandler(delivered,nil) }
        }
    }
}

@main
final class AppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate {
    static func main() {
        let shared = NSApplication.shared
        let delegate = AppDelegate()
        shared.delegate = delegate
        withExtendedLifetime(delegate) { shared.run() }
    }
    private var window: NSWindow!
    private var webView: WKWebView!
    private var schemeHandler: LocalGameSchemeHandler!

    func applicationDidFinishLaunching(_ notification: Notification) {
        let gameRoot = Bundle.main.resourceURL!.appendingPathComponent("Game", isDirectory: true)
        guard FileManager.default.fileExists(atPath: gameRoot.appendingPathComponent("index.html").path) else {
            showSetupError()
            return
        }

        NSApp.setActivationPolicy(.regular)
        NSApp.mainMenu = makeMainMenu()

        schemeHandler = LocalGameSchemeHandler(root: gameRoot)
        let configuration = WKWebViewConfiguration()
        #if ATQA
        configuration.websiteDataStore = .nonPersistent()
        #else
        configuration.websiteDataStore = makeWebsiteDataStore()
        #endif
        configuration.userContentController.addScriptMessageHandler(GalleryVoice(), contentWorld: .page, name: "galleryVoice")
        configuration.setURLSchemeHandler(schemeHandler, forURLScheme: gameScheme)
        configuration.preferences.isElementFullscreenEnabled = true
        configuration.mediaTypesRequiringUserActionForPlayback = []

        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsMagnification = false
        webView.autoresizingMask = [.width, .height]

        window = NSWindow(
            contentRect: fittedWindowRect(),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        window.title = "Art Tycoon"
        window.titleVisibility = .visible
        window.isReleasedWhenClosed = false
        window.collectionBehavior = [.managed, .fullScreenPrimary]
        window.minSize = NSSize(width: 960, height: 600)
        window.contentView = webView
        window.delegate = self
        window.center()
        window.makeKeyAndOrderFront(nil)

        let startURL = URL(string: "\(gameScheme)://\(gameHost)/index.html")!
        webView.load(URLRequest(url: startURL, cachePolicy: .reloadIgnoringLocalCacheData))
        #if ATQA
        // Isolated smoke test of the full custom-scheme client and native bridge.
        DispatchQueue.main.asyncAfter(deadline: .now()+2.5) { [self] in
            let steps = """
            const act = async key => { await Bay.act(key) };
            const say = async action => {
                const i = Bay.chat.options.findIndex(o => o.action === action);
                if(i < 0) throw Error("Missing " + action);
                await act('say:'+i);
            };
            await act('new'); await act('begin'); await act('go:gallery'); await act('door');
            await act('chat:0'); const first = Bay.lastModel;
            await say('space'); await say('art'); await say('proof');
            await act('price:96'); await act('makeOffer:96'); const bid = Bay.lastModel;
            await act('acceptBid'); await act('sell');
            if (!Bay.world || Bay.s.saleBook.length !== 1 || Bay.s.wall[0] !== null) throw Error('Sale failed');
            return [first,bid,Bay.s.saleBook[0].price,Bay.s.cash,!!Bay.read(1)].join(' / ');
            """
            Task { @MainActor in
                do {
                    let value = try await self.webView.callAsyncJavaScript(steps, arguments: [:], in: nil, contentWorld: .page)
                    print("Mac sale verification", value as Any)
                } catch { print("Mac verification failed", error) }
                NSApp.terminate(nil)
            }
        }
        #else
        NSApp.activate(ignoringOtherApps: true)
        #endif
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url,
              url.scheme == gameScheme,
              url.host == gameHost else {
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        // Do not allow popups or a second browsing surface.
        return nil
    }

    private func makeWebsiteDataStore() -> WKWebsiteDataStore {
        // A fixed store identifier (14+) and the default persistent store (13) both live
        // outside the app bundle. The stable custom origin keeps localStorage valid if
        // Steam relocates the .app.
        if #available(macOS 14.0, *) {
            return WKWebsiteDataStore(forIdentifier: UUID(uuidString: "A2E2A6D4-6EA9-4A3A-9F6A-8A9BB70C6A10")!)
        }
        return .default()
    }

    private func fittedWindowRect() -> NSRect {
        let target = NSSize(width: 1440, height: 900)
        let visible = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
        let scale = min(1.0, min((visible.width - 80) / target.width, (visible.height - 80) / target.height))
        let size = NSSize(width: floor(target.width * scale), height: floor(target.height * scale))
        return NSRect(origin: .zero, size: size)
    }

    private func makeMainMenu() -> NSMenu {
        let menu = NSMenu()
        let appItem = NSMenuItem()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "About Art Tycoon", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Hide Art Tycoon", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        appMenu.addItem(withTitle: "Hide Others", action: #selector(NSApplication.hideOtherApplications(_:)), keyEquivalent: "h")
        appMenu.addItem(withTitle: "Show All", action: #selector(NSApplication.unhideAllApplications(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Quit Art Tycoon", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu
        menu.addItem(appItem)

        let editItem = NSMenuItem()
        let editMenu = NSMenu(title: "Edit")
        editMenu.addItem(withTitle: "Undo", action: #selector(UndoManager.undo), keyEquivalent: "z")
        editMenu.addItem(withTitle: "Redo", action: #selector(UndoManager.redo), keyEquivalent: "Z")
        editMenu.addItem(.separator())
        editMenu.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        editMenu.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        editMenu.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        editMenu.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editItem.submenu = editMenu
        menu.addItem(editItem)

        let viewItem = NSMenuItem()
        let viewMenu = NSMenu(title: "View")
        viewMenu.addItem(withTitle: "Enter Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
        viewMenu.items.last?.keyEquivalentModifierMask = [.command, .control]
        viewItem.submenu = viewMenu
        menu.addItem(viewItem)
        return menu
    }

    private func showSetupError() {
        let alert = NSAlert()
        alert.messageText = "Art Tycoon content is missing"
        alert.informativeText = "Rebuild the application with a Gallery folder containing index.html."
        alert.alertStyle = .critical
        alert.addButton(withTitle: "Quit")
        alert.runModal()
        NSApp.terminate(nil)
    }
}
