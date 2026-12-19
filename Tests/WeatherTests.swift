import Foundation

@main struct WeatherTests {
    @MainActor static func main() async {
        assert(WeatherCity.allCases.map(\.rawValue) == ["seoul", "busan", "jeju", "tokyo", "singapore", "sydney", "london", "paris", "newYork", "sanFrancisco"])
        assert(WeatherCity.allCases.filter(\.southern) == [.sydney])
        assert(WeatherCity.allCases.map(\.timeZone.identifier) == [
            "Asia/Seoul", "Asia/Seoul", "Asia/Seoul", "Asia/Tokyo", "Asia/Singapore",
            "Australia/Sydney", "Europe/London", "Europe/Paris", "America/New_York", "America/Los_Angeles"
        ])
        assert(WeatherCity.seoul.name(korean: true) == "서울")
        assert(WeatherCity.sanFrancisco.name(korean: false) == "San Francisco")
        for (code, expected) in [(0, "clear"), (1, "clear"), (3, "cloudy"), (48, "cloudy"),
                                 (51, "rain"), (82, "rain"), (77, "snow"), (86, "snow"), (99, "storm")] {
            assert(WeatherReport.condition(for: code) == expected)
        }
        assert(WeatherReport.condition(for: 98) == nil)

        let json = """
        {"timezone":"Asia/Seoul","current":{"time":1704067200,"weather_code":61},
         "daily":{"sunrise":[1704062700],"sunset":[1704097800]}}
        """
        let now = Date(timeIntervalSince1970: 1704067500)
        let parsed = WeatherReport.parse(Data(json.utf8), now: now)
        assert(parsed?.condition == "rain")
        assert(parsed?.timeZone.identifier == "Asia/Seoul")
        assert(parsed?.sunrise.timeIntervalSince1970 == 1704062700)
        assert(parsed?.sunset.timeIntervalSince1970 == 1704097800)
        assert(WeatherReport.parse(Data(json.utf8), now: now.addingTimeInterval(3600)) == nil)
        assert(WeatherReport.parse(Data("{}".utf8), now: now) == nil)
        for (from, to) in [("Asia/Seoul", "Invalid/Zone"), ("Asia/Seoul", "UTC"),
                           ("[1704062700]", "[]"), ("1704097800", "null"),
                           ("1704097800", "1704062600"), ("61", "98"), ("1704067200", "1704077200")] {
            let invalid = json.replacingOccurrences(of: from, with: to)
            assert(WeatherReport.parse(Data(invalid.utf8), now: now) == nil)
        }

        let feed = WeatherFeed()
        feed.select(nil)
        feed.refreshIfNeeded()
        assert(feed.city == nil && feed.status == "off" && feed.condition == nil)
        assert(feed.sunrise == nil && feed.sunset == nil && feed.timeZone == nil)

        let offline = WeatherFeed { _ in throw URLError(.notConnectedToInternet) }
        for city in [WeatherCity.sydney, .london, .newYork, .sanFrancisco, .seoul] {
            offline.select(city)
            assert(offline.status == "loading" && offline.timeZone == city.timeZone)
            let deadline = ContinuousClock.now + .seconds(2)
            while offline.status == "loading" && ContinuousClock.now < deadline { await Task.yield() }
            assert(offline.status == "error" && offline.timeZone == city.timeZone)
        }
        offline.select(nil)
        assert(offline.status == "off" && offline.timeZone == nil)
    }
}
