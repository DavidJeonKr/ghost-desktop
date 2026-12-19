import Foundation

@main
enum EnvironmentTests {
    static func main() {
        let date = ISO8601DateFormatter().date(from: "2026-12-19T00:00:00Z")!
        func time(_ hour: Double, south: Bool = false) -> CityTime {
            CityTime(now: date.addingTimeInterval(hour * 3600), zone: .gmt, southern: south,
                     sunrise: date.addingTimeInterval(8 * 3600), sunset: date.addingTimeInterval(16 * 3600))
        }
        assert(time(7.75).sky == "dusk" && time(10).sky == "day" && time(16.5).sky == "dusk")
        assert(time(17).sky == "night" && time(41).sky == "dusk")
        assert(time(2).season == "winter" && time(2, south: true).season == "summer")
        var plan = DisplayPlan()
        plan.reconcile([7, 9]); plan.toggle(7)
        assert(plan.enabled == [7])
        plan.toggle(9); plan.setClock("night", for: 9)
        assert(plan.enabled == [7, 9] && plan.clocks[9] == "night" && plan.clocks[7] == nil)
        plan.toggle(7); plan.reconcile([7])
        assert(plan.enabled == [7] && plan.clocks.isEmpty)
        let domain = "test.ghost.\(UUID().uuidString)"
        let prefs = UserDefaults(suiteName: domain)!
        defer { prefs.removePersistentDomain(forName: domain) }
        prefs.set("dusk", forKey: "sky"); prefs.set(true, forKey: "rain")
        var options = CityOptions(settings: prefs)
        assert(options.values["motion"] == "live")
        assert(!options.set(key: "motion", value: "broken", settings: prefs))
        for mode in ["events", "static", "live"] {
            assert(options.set(key: "motion", value: mode, settings: prefs))
            assert(CityOptions(settings: prefs).values["motion"] == mode)
        }
        assert(options.values["clock"] == "dusk" && options.values["weather"] == "rain")
        assert(!options.set(key: "commits", value: "9999", settings: prefs))
        assert(!options.set(key: "clock", value: "broken", settings: prefs))
        assert(options.set(key: "weather", value: "snow", settings: prefs))
        assert(CityOptions(settings: prefs).values["weather"] == "snow")
        var events = TownEvents()
        events.sync([7, 9])
        events.observe(level: 2)
        assert(events.take(7).isEmpty)
        events.observe(level: 3)
        assert(events.take(7) == [.construction])
        events.record(.delivery)
        events.record(.construction)
        events.record(.construction)
        assert(events.take(7) == [.delivery, .construction])
        events.sync([7, 9, 11])
        assert(events.take(11).isEmpty && events.take(7).isEmpty)
        assert(events.take(9) == [.delivery, .construction] && events.take(9).isEmpty)
        events.record(.construction)
        events.sync([nil])
        assert(events.take(nil).isEmpty && events.take(9).isEmpty)
        events.record(.delivery)
        events.clear()
        assert(events.take(nil).isEmpty)
        events.observe(level: 4)
        assert(events.take(nil) == [.construction])
        events.sync([7, 9])
        events.record(.delivery)
        events.record(.construction)
        assert(events.take(7, suspended: false, paused: true).isEmpty)
        assert(events.take(7).isEmpty)
        assert(events.take(9, suspended: true, paused: true).isEmpty)
        assert(events.take(9) == [.construction, .delivery])
        print("City time, seasons, display selection, v0.1 migration and settings validation passed")
    }
}
