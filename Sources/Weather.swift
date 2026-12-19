import Foundation

enum WeatherCity: String, CaseIterable {
    case seoul, busan, jeju, tokyo, singapore, sydney, london, paris, newYork, sanFrancisco

    private var center: (english: String, korean: String, latitude: Double, longitude: Double) {
        switch self {
        case .seoul: return ("Seoul", "서울", 37.5665, 126.9780)
        case .busan: return ("Busan", "부산", 35.1796, 129.0756)
        case .jeju: return ("Jeju", "제주", 33.4996, 126.5312)
        case .tokyo: return ("Tokyo", "도쿄", 35.6762, 139.6503)
        case .singapore: return ("Singapore", "싱가포르", 1.3521, 103.8198)
        case .sydney: return ("Sydney", "시드니", -33.8688, 151.2093)
        case .london: return ("London", "런던", 51.5074, -0.1278)
        case .paris: return ("Paris", "파리", 48.8566, 2.3522)
        case .newYork: return ("New York", "뉴욕", 40.7128, -74.0060)
        case .sanFrancisco: return ("San Francisco", "샌프란시스코", 37.7749, -122.4194)
        }
    }

    func name(korean: Bool) -> String { korean ? center.korean : center.english }
    var southern: Bool { center.latitude < 0 }

    var timeZone: TimeZone {
        let identifier: String
        switch self {
        case .seoul, .busan, .jeju: identifier = "Asia/Seoul"
        case .tokyo: identifier = "Asia/Tokyo"
        case .singapore: identifier = "Asia/Singapore"
        case .sydney: identifier = "Australia/Sydney"
        case .london: identifier = "Europe/London"
        case .paris: identifier = "Europe/Paris"
        case .newYork: identifier = "America/New_York"
        case .sanFrancisco: identifier = "America/Los_Angeles"
        }
        return TimeZone(identifier: identifier)!
    }

    fileprivate var forecastURL: URL {
        var url = URLComponents(string: "https://api.open-meteo.com/v1/forecast")!
        url.queryItems = [
            URLQueryItem(name: "latitude", value: String(center.latitude)),
            URLQueryItem(name: "longitude", value: String(center.longitude)),
            URLQueryItem(name: "current", value: "weather_code"),
            URLQueryItem(name: "daily", value: "sunrise,sunset"),
            URLQueryItem(name: "timeformat", value: "unixtime"),
            URLQueryItem(name: "timezone", value: "auto"),
            URLQueryItem(name: "forecast_days", value: "1")
        ]
        return url.url!
    }
}

struct WeatherReport {
    let condition: String
    let sunrise: Date
    let sunset: Date
    let timeZone: TimeZone
    let observed: Date

    static func condition(for code: Int) -> String? {
        switch code {
        case 0, 1: return "clear"
        case 2, 3, 45, 48: return "cloudy"
        case 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82: return "rain"
        case 71, 73, 75, 77, 85, 86: return "snow"
        case 95, 96, 99: return "storm"
        default: return nil
        }
    }

    func isFresh(at now: Date) -> Bool {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = timeZone
        return (-300...3600).contains(now.timeIntervalSince(observed))
            && calendar.isDate(sunrise, inSameDayAs: now)
            && calendar.isDate(sunset, inSameDayAs: now)
    }

    static func parse(_ data: Data, now: Date) -> WeatherReport? {
        struct Response: Decodable {
            struct Current: Decodable { let time: Int; let weather_code: Int }
            struct Daily: Decodable { let sunrise: [Int]; let sunset: [Int] }
            let timezone: String
            let current: Current
            let daily: Daily
        }
        guard let body = try? JSONDecoder().decode(Response.self, from: data),
              let zone = TimeZone(identifier: body.timezone),
              let condition = condition(for: body.current.weather_code),
              body.daily.sunrise.count == 1, body.daily.sunset.count == 1,
              let rise = body.daily.sunrise.first, let set = body.daily.sunset.first,
              rise < set else { return nil }
        let report = WeatherReport(condition: condition,
                                   sunrise: Date(timeIntervalSince1970: Double(rise)),
                                   sunset: Date(timeIntervalSince1970: Double(set)),
                                   timeZone: zone,
                                   observed: Date(timeIntervalSince1970: Double(body.current.time)))
        return report.isFresh(at: now) ? report : nil
    }
}

private final class NoWeatherRedirects: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

@MainActor final class WeatherFeed {
    private(set) var city: WeatherCity?
    private(set) var status = "off"
    var condition: String? { report?.condition }
    var sunrise: Date? { report?.sunrise }
    var sunset: Date? { report?.sunset }
    var timeZone: TimeZone? { report?.timeZone ?? city?.timeZone }

    private var report: WeatherReport?
    private var nextRefresh = Date.distantPast
    private var request: Task<Void, Never>?
    private let fetch: @MainActor (URL) async throws -> (Data, URLResponse)
    private static let session: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.httpCookieStorage = nil
        config.httpShouldSetCookies = false
        config.urlCredentialStorage = nil
        config.urlCache = nil
        config.requestCachePolicy = .reloadIgnoringLocalCacheData
        config.timeoutIntervalForRequest = 10
        config.timeoutIntervalForResource = 20
        return URLSession(configuration: config, delegate: NoWeatherRedirects(), delegateQueue: nil)
    }()

    convenience init() {
        self.init { url in try await WeatherFeed.session.data(from: url) }
    }

    init(fetch: @escaping @MainActor (URL) async throws -> (Data, URLResponse)) {
        self.fetch = fetch
    }

    func select(_ city: WeatherCity?) {
        guard self.city != city else { return }
        request?.cancel()
        request = nil
        report = nil
        self.city = city
        status = "off"
        nextRefresh = .distantPast
        refreshIfNeeded()
    }

    func refreshIfNeeded() {
        guard let city else { return }
        let now = Date()
        if let report, !report.isFresh(at: now) {
            self.report = nil
            nextRefresh = .distantPast
        }
        guard request == nil, now >= nextRefresh else { return }
        status = "loading"
        request = Task { [weak self] in
            guard !Task.isCancelled, let self else { return }
            let result = try? await fetch(city.forecastURL)
            guard !Task.isCancelled, self.city == city else { return }
            request = nil
            let received = Date()
            guard let (data, response) = result,
                  (response as? HTTPURLResponse)?.statusCode == 200,
                  let fresh = WeatherReport.parse(data, now: received) else {
                report = nil
                status = "error"
                nextRefresh = received.addingTimeInterval(30 * 60)
                return
            }
            report = fresh
            status = "live"
            nextRefresh = received.addingTimeInterval(15 * 60)
        }
    }
}
