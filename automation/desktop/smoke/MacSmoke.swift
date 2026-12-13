// Appended to HiveIDE.swift with its @main annotation removed, like chat.test.sh.
@main
struct DesktopSmoke {
    @MainActor static func main() throws {
        _ = NSApplication.shared
        NSApp.setActivationPolicy(.accessory)
        guard !NSScreen.screens.isEmpty else {
            fputs("BLOCKED: no display available. Run in an interactive macOS session with WindowServer access.\n", stderr)
            exit(2)
        }
        let output = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
        let suite = "hive-desktop-smoke-\(UUID().uuidString)"
        let defaults = UserDefaults(suiteName: suite)!
        defer { defaults.removePersistentDomain(forName: suite) }
        let s = IdeStore(defaults: defaults, startPolling: false)
        let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1240, height: 800),
                              styleMask: [.titled, .resizable], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        defer { window.close() }
        let pages: [(String, Page)] = [("ideas", .chat), ("chat", .chat), ("agents", .agents), ("rules", .rules),
            ("data", .knowledge), ("apps", .apps), ("devices", .devices), ("accounts", .accounts)]
        for populated in [false, true] {
            if populated {
                s.notes = [ObjectItem(["id": 1, "kind": "note", "title": "Smoke test idea", "data": ["text": "A disposable idea"]])]
                s.tasks = [TaskItem(id: 1, title: "Smoke test task", status: "working", project: "", need: "", updated: 1)]
                s.rules = [RuleItem(id: 1, text: "Smoke test rule", scope: "", code: "")]
                s.facts = [Fact(id: 1, section: "Facts", key: "smoke", value: "Fixture value")]
                s.apps = [AppItem(["slug": "smoke", "title": "Smoke app", "description": "Fixture only"])]
                s.nodes = [NodeItem(id: "smoke", name: "Test Mac", kind: "mac", seen: 1)]
            }
            s.market = []; s.pairTicket = "SMOKE-NOT-A-REAL-TICKET"
            for (name, page) in pages {
                s.page = page
                s.dashboard = name != "chat"
                for (width, height) in [(900, 600), (1240, 800)] {
                    let host = NSHostingView(rootView: ContentView(s: s).frame(width: CGFloat(width), height: CGFloat(height)))
                    window.setContentSize(NSSize(width: width, height: height))
                    window.contentView = host
                    host.frame = NSRect(x: 0, y: 0, width: width, height: height)
                    window.orderFront(nil)
                    RunLoop.main.run(until: Date().addingTimeInterval(0.15))
                    host.layoutSubtreeIfNeeded()
                    guard host.bounds.width >= 900,
                          let bitmap = host.bitmapImageRepForCachingDisplay(in: host.bounds) else {
                        throw NSError(domain: "Smoke: cannot capture \(name), bounds=\(host.bounds), screens=\(NSScreen.screens.count). Run in an interactive desktop session with WindowServer access.", code: 1)
                    }
                    host.cacheDisplay(in: host.bounds, to: bitmap)
                    let file = "\(populated ? "populated" : "empty")-\(name)-\(width).png"
                    guard let png = bitmap.representation(using: .png, properties: [:]), png.count > 1000 else {
                        throw NSError(domain: "Smoke: empty \(file)", code: 1)
                    }
                    try png.write(to: output.appendingPathComponent(file))
                    print("PASS render \(file)")
                }
            }
        }
        print("PASS: native window and 32 page/state/size renders; live integrations untested")
    }
}
