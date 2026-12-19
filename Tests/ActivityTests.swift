import Foundation

@main
enum ActivityTests {
    static func main() {
        let start = ActivitySnapshot(uptime: 10, ticks: [10, 20, 30, 40], interfaces: [
            "en0": .init(received: 100, sent: 200),
            "en1": .init(received: 300, sent: 400),
            "en2": .init(received: .max, sent: .max)
        ])
        let end = ActivitySnapshot(uptime: 12, ticks: [11, 22, 36, 41], interfaces: [
            "en0": .init(received: 120, sent: 210),
            "en1": .init(received: 340, sent: 430),
            "en2": .init(received: 5, sent: 10),
            "en3": .init(received: 900, sent: 700)
        ])
        let sample = end.sample(since: start)
        assert(sample.cpu == 0.4 && sample.down == 30 && sample.up == 20)

        let reset = ActivitySnapshot(uptime: 14, ticks: [0, 25, 40, 41], interfaces: [:])
        let missing = ActivitySnapshot(uptime: 16, ticks: nil, interfaces: [:])
        for value in [start.sample(since: nil), start.sample(since: start), start.sample(since: end),
                      reset.sample(since: end), missing.sample(since: reset)] {
            assert(value.cpu == 0 && value.down == 0 && value.up == 0)
        }

        let sampler = ActivitySampler()
        let baseline = sampler.sample()
        assert(baseline.cpu == 0 && baseline.down == 0 && baseline.up == 0)
        Thread.sleep(forTimeInterval: 0.1)
        let live = sampler.sample()
        assert((0...1).contains(live.cpu))
        assert(live.down.isFinite && live.down >= 0 && live.up.isFinite && live.up >= 0)
    }
}
