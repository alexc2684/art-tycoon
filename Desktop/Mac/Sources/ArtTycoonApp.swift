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
        configuration.websiteDataStore = makeWebsiteDataStore()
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
        NSApp.activate(ignoringOtherApps: true)
        #if ATQA
        DispatchQueue.main.asyncAfter(deadline: .now()+2.5) { [self] in
            let steps = """
            (() => {
                let A = window.Audio; window.Audio=function(...args){window.song=new A(...args);return window.song};
                act('sound');
                let first = document.querySelector('h1')?.innerText || 'no start screen';
                let isRead = localStorage.getItem('arttycoon-les-save-1');
                if (!isRead) {
                    act('start');act('autopick');act('hang');act('door');act('talk:0');act('listen:0');act('offer:0:0');act('pitch:0:0:0');
                } else {
                    act('resume');act('ledger');
                }
                return [first,isRead?'restore':'new',document.querySelector('h2')?.innerText, s.sold, s.cash, document.querySelector('.room').naturalWidth, !!readGame(), document.fonts.check('20px Fraunces')].join(' ');
            })()
            """
            webView.evaluateJavaScript(steps) { answer, err in
                NSLog("ArtTycoon QA %@ %@",String(describing:answer),String(describing:err))
                DispatchQueue.main.asyncAfter(deadline: .now()+1.25) { [self] in
                    webView.evaluateJavaScript("[document.querySelector('.room').naturalWidth, song.currentTime, song.duration, song.error?.code || 'no error'].join(' / ')") { a,e in
                        NSLog("Mac verification %@", String(describing:a))
                        NSApp.terminate(nil)
                    }
                }
            }
        }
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
