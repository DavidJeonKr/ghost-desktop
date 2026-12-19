import AppKit
import ServiceManagement
import WebKit

private extension NSScreen {
    var displayID: UInt32 { (deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber)?.uint32Value ?? 0 }
}

@main
@MainActor
final class GhostDesktop: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    private let sampler = ActivitySampler()
    private let settings = UserDefaults.standard
    private var status: NSStatusItem!
    private var preview: NSWindow!
    private var displays = DisplayPlan()
    private var surfaces: [UInt32: NSWindow] = [:]
    private var loaded = Set<ObjectIdentifier>()
    private var hidden = Set<ObjectIdentifier>()
    private lazy var options = CityOptions(settings: settings)
    private let weather = WeatherFeed()
    private var activeSeconds = 0
    private var lastTick = ProcessInfo.processInfo.systemUptime
    private var lastSave = 0
    private var rainSelected = false
    private var web: WKWebView!
    private var timer: Timer?
    private var git: ActivityWatch?
    private var folder: ActivityWatch?
    private var events = TownEvents()
    private var wallpaper = false
    private var paused = NSWorkspace.shared.accessibilityDisplayShouldReduceMotion
    private var ready = false
    private let korean = Locale.preferredLanguages.first?.hasPrefix("ko") == true

    static func main() {
        let app = NSApplication.shared
        let delegate = GhostDesktop()
        app.delegate = delegate
        app.setActivationPolicy(.accessory)
        withExtendedLifetime(delegate) { app.run() }
    }

    private func t(_ en: String, _ ko: String) -> String { korean ? ko : en }

    func applicationDidFinishLaunching(_ notification: Notification) {
        _ = sampler.sample()
        activeSeconds = min(21600, max(0, settings.integer(forKey: "activeSeconds")))
        lastSave = activeSeconds
        displays.reconcile(NSScreen.screens.map(\.displayID))
        status = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        status.button?.image = Self.spirit()
        status.button?.toolTip = "Ghost Desktop"
        status.button?.setAccessibilityLabel("Ghost Desktop")
        web = makeWeb(surface: false)
        let screen = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1100, height: 720)
        let size = NSSize(width: min(1120, screen.width * 0.9), height: min(680, screen.height * 0.88))
        preview = NSWindow(contentRect: NSRect(origin: .zero, size: size), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        preview.title = "Ghost Desktop"
        preview.minSize = NSSize(width: 640, height: 420)
        preview.isReleasedWhenClosed = false
        preview.collectionBehavior = [.fullScreenNone, .moveToActiveSpace]
        preview.center()
        preview.contentView = web
        showPreview()
        let timer = Timer(timeInterval: 1, repeats: true) { [weak self] _ in
            MainActor.assumeIsolated { self?.update() }
        }
        timer.tolerance = 0.2
        RunLoop.main.add(timer, forMode: .common)
        self.timer = timer
    }

    func applicationWillTerminate(_ notification: Notification) {
        settings.set(activeSeconds, forKey: "activeSeconds")
    }

    private func makeWeb(surface: Bool) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self, name: "ghost")
        if surface {
            config.userContentController.addUserScript(WKUserScript(source: "window.ghostSurface = true", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = self
        let city = Bundle.main.resourceURL!.appendingPathComponent("City", isDirectory: true)
        view.loadFileURL(city.appendingPathComponent("index.html"), allowingReadAccessTo: city)
        return view
    }

    private static func spirit() -> NSImage {
        let rows = ["    xxxx    ","  xxxxxxxx  "," xxxxxxxxxx "," xxxxxxxxxx ","xxx  xx  xxx","xxx  xx  xxx","xxxxxxxxxxxx","xxxxxxxxxxxx","xxxxxxxxxxxx","xxxxxxxxxxxx","xxx xxxx xxx"," x   xx   x "]
        let image = NSImage(size: NSSize(width: 18, height: 18), flipped: true) { _ in
            NSColor.black.setFill()
            for (y, row) in rows.enumerated() {
                for (x, pixel) in row.enumerated() where pixel == "x" {
                    NSRect(x: CGFloat(x) * 1.5, y: CGFloat(y) * 1.5, width: 1.5, height: 1.5).fill()
                }
            }
            return true
        }
        image.isTemplate = true
        return image
    }

    private func menu() {
        let list = NSMenu()
        rainSelected = ["rain", "storm"].contains(currentWeather)
        func item(_ title: String, _ action: Selector, key: String = "") -> NSMenuItem {
            let entry = list.addItem(withTitle: title, action: action, keyEquivalent: key)
            entry.target = self
            return entry
        }
        _ = item(t("Show Preview", "미리보기 열기"), #selector(showPreview))
        if !wallpaper && ready { _ = item(t("Use as Wallpaper", "바탕화면으로 사용"), #selector(useDesktop)) }
        if ready {
            if options.values["motion"] != "static" {
                _ = item(paused ? t("Resume", "재생") : t("Pause", "일시 정지"), #selector(togglePause))
            }
            item(t("Rain", "비"), #selector(toggleRain)).state = rainSelected ? .on : .off
        }
        list.addItem(.separator())
        let motion = NSMenuItem()
        motion.title = t("Motion", "움직임")
        let modes = NSMenu()
        motion.submenu = modes
        for (value, title) in [("live", t("Live", "항상 움직임")), ("events", t("Event-driven", "이벤트만")), ("static", t("Static", "정적"))] {
            let entry = modes.addItem(withTitle: title, action: #selector(changeMotion(_:)), keyEquivalent: "")
            entry.target = self
            entry.representedObject = value
            entry.state = options.values["motion"] == value ? .on : .off
        }
        list.addItem(motion)
        list.addItem(displayMenu())
        list.addItem(weatherMenu())
        let login = SMAppService.mainApp.status
        let loginItem = item(t("Open Preview at Login", "로그인 시 미리보기 열기"), #selector(toggleLogin))
        loginItem.state = login == .enabled ? .on : (login == .requiresApproval ? .mixed : .off)
        list.addItem(.separator())
        _ = item(git == nil ? t("Watch Git Repository…", "Git 저장소 선택…") : t("Stop Watching Git", "Git 감지 중지"), #selector(chooseGit))
        _ = item(folder == nil ? t("Watch Folder…", "폴더 선택…") : t("Stop Watching Folder", "폴더 감지 중지"), #selector(chooseFolder))
        list.addItem(.separator())
        _ = item(t("Quit Ghost Desktop", "Ghost Desktop 종료"), #selector(quit), key: "q")
        status.menu = list
    }

    @objc private func quit() { NSApp.terminate(nil) }
    @objc private func changeMotion(_ sender: NSMenuItem) {
        if let value = sender.representedObject as? String { apply(key: "motion", value: value) }
    }
    @objc private func togglePause() {
        paused.toggle()
        menu()
        update(force: true)
    }
    @objc private func toggleRain() {
        let value = ["rain", "storm"].contains(currentWeather) ? "clear" : "rain"
        apply(key: "weather", value: value)
    }

    @objc private func toggleLogin() {
        let service = SMAppService.mainApp
        do {
            if service.status == .enabled || service.status == .requiresApproval {
                try service.unregister()
            } else {
                try service.register()
                if service.status == .requiresApproval { SMAppService.openSystemSettingsLoginItems() }
            }
        } catch {
            let alert = NSAlert(error: error)
            alert.informativeText += t("\nMove the app to Applications and check Login Items in System Settings.", "\n앱을 응용 프로그램 폴더로 이동하고 시스템 설정의 로그인 항목을 확인하세요.")
            alert.runModal()
        }
        menu()
    }

    private var currentWeather: String { weather.condition ?? options.values["weather"] ?? "clear" }

    private func weatherMenu() -> NSMenuItem {
        let title = weather.city?.name(korean: korean) ?? t("Off", "꺼짐")
        let root = NSMenuItem()
        root.title = t("Live weather: ", "실시간 날씨: ") + title
        let list = NSMenu()
        root.submenu = list
        let label = list.addItem(withTitle: t("City coordinates sent to Open-Meteo", "선택한 도시 좌표를 Open-Meteo로 전송"), action: nil, keyEquivalent: "")
        label.isEnabled = false
        let choices: [WeatherCity?] = [nil] + WeatherCity.allCases.map { Optional($0) }
        for city in choices {
            let entry = list.addItem(withTitle: city?.name(korean: korean) ?? t("Off", "끄기"), action: #selector(selectCity(_:)), keyEquivalent: "")
            entry.representedObject = city?.rawValue
            entry.target = self
            entry.state = city == weather.city ? .on : .off
        }
        return root
    }

    @objc private func selectCity(_ sender: NSMenuItem) {
        weather.select((sender.representedObject as? String).flatMap(WeatherCity.init(rawValue:)))
        menu()
        update(force: true)
    }

    private func displayMenu() -> NSMenuItem {
        let root = NSMenuItem()
        root.title = t("Displays", "디스플레이") + " (\(displays.enabled.count)/\(NSScreen.screens.count))"
        let list = NSMenu()
        root.submenu = list
        for (i, screen) in NSScreen.screens.enumerated() {
            let id = screen.displayID
            let selected = displays.enabled.contains(id)
            let clockName = ["auto": t("Auto", "자동"), "day": t("Day", "낮"), "dusk": t("Dusk", "노을"), "night": t("Night", "밤")]
            let skyName = displays.clocks[id].flatMap { clockName[$0] } ?? t("Match preview", "미리보기와 동일")
            let detail = selected ? skyName : t("Off", "꺼짐")
            let entry = list.addItem(withTitle: "\(i + 1). \(screen.localizedName) · \(detail)", action: nil, keyEquivalent: "")
            entry.state = selected ? .on : .off
            let sub = NSMenu()
            entry.submenu = sub
            let toggle = sub.addItem(withTitle: t("Use on this display", "이 화면에서 사용"), action: #selector(toggleDisplay(_:)), keyEquivalent: "")
            toggle.target = self
            toggle.tag = Int(id)
            toggle.state = entry.state
            sub.autoenablesItems = false
            toggle.isEnabled = !selected || displays.enabled.count > 1
            sub.addItem(.separator())
            for (value, title) in [("inherit", t("Match preview", "미리보기와 동일")), ("auto", t("Auto", "자동")), ("day", t("Day", "낮")), ("dusk", t("Dusk", "노을")), ("night", t("Night", "밤"))] {
                let sky = sub.addItem(withTitle: title, action: #selector(changeDisplaySky(_:)), keyEquivalent: "")
                sky.target = self
                sky.tag = Int(id)
                sky.representedObject = value
                sky.state = (displays.clocks[id] ?? "inherit") == value ? .on : .off
            }
        }
        return root
    }

    @objc private func toggleDisplay(_ sender: NSMenuItem) {
        displays.toggle(UInt32(sender.tag))
        syncDisplays()
    }

    @objc private func changeDisplaySky(_ sender: NSMenuItem) {
        guard let clock = sender.representedObject as? String else { return }
        displays.setClock(clock, for: UInt32(sender.tag))
        menu()
        update(force: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { !wallpaper }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        showPreview()
        return true
    }

    func applicationDidChangeScreenParameters(_ notification: Notification) {
        if status != nil { syncDisplays() }
    }

    private func syncDisplays() {
        let screens = NSScreen.screens
        displays.reconcile(screens.map(\.displayID))
        events.sync(wallpaper ? displays.enabled.map { Optional($0) } : [nil])
        for id in Array(surfaces.keys) where !wallpaper || !displays.enabled.contains(id) {
            guard let window = surfaces.removeValue(forKey: id), let view = window.contentView as? WKWebView else { continue }
            loaded.remove(ObjectIdentifier(view))
            hidden.remove(ObjectIdentifier(view))
            view.configuration.userContentController.removeScriptMessageHandler(forName: "ghost")
            view.navigationDelegate = nil
            window.orderOut(nil)
            window.contentView = nil
            window.close()
        }
        if wallpaper {
            for screen in screens where displays.enabled.contains(screen.displayID) {
                if let window = surfaces[screen.displayID] {
                    window.setFrame(screen.frame, display: true)
                    continue
                }
                let window = NSWindow(contentRect: screen.frame, styleMask: .borderless, backing: .buffered, defer: false)
                window.level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopWindow)) + 1)
                window.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
                window.ignoresMouseEvents = true
                window.hasShadow = false
                window.isReleasedWhenClosed = false
                window.isExcludedFromWindowsMenu = true
                window.backgroundColor = .black
                window.contentView = makeWeb(surface: true)
                surfaces[screen.displayID] = window
            }
        }
        menu()
        update(force: true)
    }

    @objc private func showPreview() {
        if preview.isMiniaturized { preview.deminiaturize(nil) }
        preview.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        wallpaper = false
        syncDisplays()
    }

    @objc private func useDesktop() {
        guard !wallpaper, ready, !NSScreen.screens.isEmpty else { return }
        wallpaper = true
        preview.orderOut(nil)
        syncDisplays()
    }

    @objc private func chooseGit() {
        if git != nil { git = nil } else { choose(.git) }
        menu()
    }

    @objc private func chooseFolder() {
        if folder != nil { folder = nil } else { choose(.folder) }
        menu()
    }

    private func choose(_ kind: ActivityWatch.Kind) {
        NSApp.activate(ignoringOtherApps: true)
        let panel = NSOpenPanel()
        panel.canChooseDirectories = true
        panel.canChooseFiles = false
        panel.message = kind == .git
            ? t("Choose a repository with .git/logs/HEAD. Only the number of new commits is saved.", "커밋 기록(.git/logs/HEAD)이 있는 저장소를 고르세요. 새 커밋 수만 저장합니다.")
            : t("Choose a folder to send a truck when new files arrive. Names stay in memory only.", "새 파일이 들어오면 트럭을 보낼 폴더를 고르세요. 파일 이름은 메모리에만 둡니다.")
        guard panel.runModal() == .OK, let url = panel.url else { return }
        let watch = ActivityWatch(directory: url, kind: kind) { [weak self] count in
            guard let self else { return }
            guard let count else {
                if kind == .git { self.git = nil } else { self.folder = nil }
                self.menu()
                return
            }
            if kind == .git {
                let previous = self.settings.integer(forKey: "commits")
                self.settings.set(min(Int.max - count, max(0, previous)) + count, forKey: "commits")
                self.events.record(.construction)
            } else { self.events.record(.delivery) }
        }
        if kind == .git { git = watch } else { folder = watch }
        if watch == nil {
            let alert = NSAlert()
            alert.messageText = t("Cannot watch this folder", "이 폴더를 감지할 수 없습니다")
            alert.informativeText = panel.message
            alert.runModal()
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let index = Bundle.main.resourceURL?.appendingPathComponent("City/index.html")
        decisionHandler(action.request.url?.standardizedFileURL == index?.standardizedFileURL && action.targetFrame?.isMainFrame == true ? .allow : .cancel)
    }

    private func apply(key: String, value: String) {
        let wasStatic = options.values["motion"] == "static"
        guard options.set(key: key, value: value, settings: settings) else { return }
        if key == "motion" && (wasStatic || value == "static") { events.clear() }
        if key == "weather" { weather.select(nil) }
        menu()
        update(force: true)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let view = message.webView,
              let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        if view !== web {
            guard type == "ready", let window = surfaces.values.first(where: { $0.contentView === view }) else { return }
            loaded.insert(ObjectIdentifier(view))
            window.orderFrontRegardless()
            update(force: true)
            return
        }
        switch type {
        case "ready":
            ready = true
            loaded.insert(ObjectIdentifier(view))
            update(force: true)
        case "wallpaper": useDesktop(); return
        case "pause":
            paused = body["value"] as? Bool ?? paused
            update(force: true)
        case "setting":
            guard let key = body["key"] as? String, let value = body["value"] as? String else { return }
            apply(key: key, value: value)
            return
        default: return
        }
        menu()
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        loaded.remove(ObjectIdentifier(webView))
        hidden.remove(ObjectIdentifier(webView))
        if webView === web { ready = false }
        menu()
        webView.reload()
    }

    private func update(force: Bool = false) {
        guard ready else { return }
        let uptime = ProcessInfo.processInfo.systemUptime
        let life = LifeSignals.sample()
        if !force {
            if !life.idle, uptime - lastTick < 4 {
                activeSeconds = min(21600, activeSeconds + max(0, Int((uptime - lastTick).rounded())))
            }
            lastTick = uptime
            if activeSeconds - lastSave >= 60 {
                settings.set(activeSeconds, forKey: "activeSeconds")
                lastSave = activeSeconds
            }
        }
        weather.refreshIfNeeded()
        if rainSelected != ["rain", "storm"].contains(currentWeather) { menu() }
        let time = CityTime(now: Date(), zone: weather.timeZone ?? .current, southern: weather.city?.southern == true,
                            sunrise: weather.sunrise, sunset: weather.sunset)
        let commits = max(0, settings.integer(forKey: "commits"))
        let town = TownGrowth(activeSeconds: activeSeconds, commits: commits)
        events.observe(level: town.level)
        if options.values["motion"] == "static" { events.clear() }
        let sample = sampler.sample()
        let apps = NSWorkspace.shared.runningApplications.filter { $0.activationPolicy == .regular }.count
        var data: [String: Any] = ["cpu": sample.cpu, "down": sample.down, "up": sample.up, "apps": apps,
            "commits": commits, "watchGit": git != nil, "watchFolder": folder != nil,
            "paused": paused, "init": force,
            "level": town.level, "progress": town.progress, "coding": life.coding, "audio": life.audio, "idle": life.idle,
            "sky": time.sky, "season": time.season, "weather": currentWeather,
            "liveCity": weather.city?.name(korean: korean) ?? "", "weatherStatus": weather.status,
            "lowPower": ProcessInfo.processInfo.isLowPowerModeEnabled]
        data.merge(options.values) { previous, _ in previous }
        func send(_ window: NSWindow, display: UInt32?) {
            guard let view = window.contentView as? WKWebView else { return }
            let id = ObjectIdentifier(view)
            guard loaded.contains(id) else { return }
            let suspended = !window.occlusionState.contains(.visible) || (display == nil && (wallpaper || window.isMiniaturized))
            if suspended {
                if !hidden.insert(id).inserted && !force { return }
            } else {
                hidden.remove(id)
            }
            var frame = data
            let effects = events.take(display, suspended: suspended, paused: paused)
            frame["delivery"] = effects.contains(.delivery)
            frame["construction"] = effects.contains(.construction)
            frame["wallpaper"] = display != nil
            frame["suspended"] = suspended
            if let display, let clock = displays.clocks[display] { frame["clock"] = clock }
            view.callAsyncJavaScript("window.ghost.update(data)", arguments: ["data": frame], in: nil, in: .page, completionHandler: nil)
        }
        send(preview, display: nil)
        for (id, window) in surfaces { send(window, display: id) }
    }
}
