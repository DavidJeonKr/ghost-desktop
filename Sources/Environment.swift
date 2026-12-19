import Foundation

struct CityTime {
    let sky: String
    let season: String

    init(now: Date, zone: TimeZone, southern: Bool, sunrise: Date?, sunset: Date?) {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = zone
        let month = calendar.component(.month, from: now)
        let index = ((month % 12) / 3 + (southern ? 2 : 0)) % 4
        season = ["winter", "spring", "summer", "autumn"][index]
        if let sunrise, let sunset, sunrise < sunset,
           calendar.isDate(now, inSameDayAs: sunrise), calendar.isDate(now, inSameDayAs: sunset) {
            if abs(now.timeIntervalSince(sunrise)) <= 1800 || abs(now.timeIntervalSince(sunset)) <= 2700 {
                sky = "dusk"
            } else {
                sky = now > sunrise && now < sunset ? "day" : "night"
            }
        } else {
            switch calendar.component(.hour, from: now) {
            case 7..<17: sky = "day"
            case 6, 17, 18: sky = "dusk"
            default: sky = "night"
            }
        }
    }
}

struct CityOptions {
    static let allowed = [
        "motion": ["live", "events", "static"],
        "clock": ["auto", "day", "dusk", "night"],
        "weather": ["clear", "cloudy", "rain", "snow", "storm"],
        "seasonMode": ["auto", "spring", "summer", "autumn", "winter"],
        "moodMode": ["auto", "idle", "walk", "code", "music", "sleep", "umbrella", "celebrate"]
    ]
    private(set) var values: [String: String] = [:]

    init(settings: UserDefaults) {
        for (key, choices) in Self.allowed {
            let legacy = key == "clock" ? settings.string(forKey: "sky") : nil
            let fallback = key == "weather" && settings.bool(forKey: "rain") ? "rain" : choices[0]
            let value = settings.string(forKey: key) ?? legacy ?? fallback
            values[key] = choices.contains(value) ? value : fallback
        }
    }

    mutating func set(key: String, value: String, settings: UserDefaults) -> Bool {
        guard Self.allowed[key]?.contains(value) == true else { return false }
        values[key] = value
        settings.set(value, forKey: key)
        return true
    }
}

struct TownEvents {
    enum Effect { case construction, delivery }
    private var pending: [UInt32?: Set<Effect>] = [:]
    private var lastLevel: Int?

    mutating func sync(_ displays: [UInt32?]) {
        pending = Dictionary(uniqueKeysWithValues: displays.map { ($0, pending[$0] ?? []) })
    }

    mutating func observe(level: Int) {
        if let lastLevel, level > lastLevel { record(.construction) }
        lastLevel = level
    }

    mutating func record(_ effect: Effect) {
        for id in pending.keys { pending[id]?.insert(effect) }
    }

    mutating func take(_ id: UInt32?, suspended: Bool = false, paused: Bool = false) -> Set<Effect> {
        guard !suspended, let effects = pending[id], !effects.isEmpty else { return [] }
        pending[id] = []
        return paused ? [] : effects
    }

    mutating func clear() {
        pending = pending.mapValues { _ in [] }
    }
}

struct DisplayPlan {
    private(set) var enabled: Set<UInt32> = []
    private(set) var clocks: [UInt32: String] = [:]

    mutating func reconcile(_ connected: [UInt32]) {
        enabled.formIntersection(connected)
        clocks = clocks.filter { connected.contains($0.key) }
        if enabled.isEmpty, let primary = connected.first { enabled.insert(primary) }
    }

    mutating func toggle(_ id: UInt32) {
        if !enabled.contains(id) { enabled.insert(id) }
        else if enabled.count > 1 { enabled.remove(id) }
    }

    mutating func setClock(_ value: String, for id: UInt32) {
        if value == "inherit" { clocks.removeValue(forKey: id) }
        else if CityOptions.allowed["clock"]?.contains(value) == true { clocks[id] = value }
    }
}
