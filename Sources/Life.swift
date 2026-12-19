import AppKit
import CoreAudio

struct LifeSignals {
    let idle: Bool
    let coding: Bool
    let audio: Bool

    @MainActor
    static func sample() -> LifeSignals {
        let anyInput = CGEventType(rawValue: UInt32.max)!
        let elapsed = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: anyInput)
        return LifeSignals(
            idle: elapsed >= 180,
            coding: isCodingApp(NSWorkspace.shared.frontmostApplication?.bundleIdentifier),
            audio: defaultOutputIsRunning()
        )
    }

    private static let codingApps: Set<String> = [
        "com.apple.dt.Xcode", "com.microsoft.VSCode", "com.microsoft.VSCodeInsiders",
        "com.vscodium", "com.todesktop.230313mzl4w4u92", "dev.zed.Zed",
        "com.sublimetext.4", "com.sublimetext.3", "com.panic.Nova",
        "com.jetbrains.intellij", "com.jetbrains.intellij.ce", "com.jetbrains.AppCode",
        "com.jetbrains.CLion", "com.jetbrains.goland", "com.jetbrains.PhpStorm",
        "com.jetbrains.pycharm", "com.jetbrains.pycharm.ce", "com.jetbrains.rider",
        "com.jetbrains.WebStorm", "com.jetbrains.rustrover", "com.google.android.studio",
        "com.apple.Terminal", "com.googlecode.iterm2", "com.mitchellh.ghostty",
        "dev.warp.Warp-Stable", "org.alacritty", "net.kovidgoyal.kitty", "com.github.wez.wezterm"
    ]

    static func isCodingApp(_ bundleIdentifier: String?) -> Bool {
        guard let bundleIdentifier else { return false }
        return codingApps.contains(bundleIdentifier)
    }

    private static func defaultOutputIsRunning() -> Bool {
        guard let device = property(AudioObjectID(kAudioObjectSystemObject), kAudioHardwarePropertyDefaultOutputDevice),
              device != kAudioObjectUnknown,
              let running = property(device, kAudioDevicePropertyDeviceIsRunningSomewhere) else { return false }
        return running != 0
    }

    private static func property(_ object: AudioObjectID, _ selector: AudioObjectPropertySelector) -> UInt32? {
        var address = AudioObjectPropertyAddress(
            mSelector: selector, mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain
        )
        var value: UInt32 = 0
        var size = UInt32(MemoryLayout<UInt32>.size)
        guard AudioObjectGetPropertyData(object, &address, 0, nil, &size, &value) == noErr,
              size == MemoryLayout<UInt32>.size else { return nil }
        return value
    }
}

struct TownGrowth {
    let level: Int
    let progress: Int

    init(activeSeconds: Int, commits: Int) {
        let thresholds = [0, 10, 30, 90, 180, 360]
        let cap = thresholds[thresholds.count - 1]
        let minutes = min(cap, max(0, activeSeconds) / 60) + min(cap / 10, max(0, commits)) * 10
        guard let next = thresholds.firstIndex(where: { $0 > minutes }) else {
            level = thresholds.count - 1
            progress = 100
            return
        }
        level = next - 1
        let start = thresholds[level]
        progress = (minutes - start) * 100 / (thresholds[next] - start)
    }
}
