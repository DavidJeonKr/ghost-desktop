import Darwin
import Foundation

struct ActivitySample {
    let cpu: Double
    let down: Double
    let up: Double
}

struct ActivitySnapshot {
    struct Traffic {
        let received: UInt32
        let sent: UInt32
    }

    let uptime: Double
    let ticks: [UInt32]?
    let interfaces: [String: Traffic]

    func sample(since previous: ActivitySnapshot?) -> ActivitySample {
        guard let previous, uptime > previous.uptime else {
            return ActivitySample(cpu: 0, down: 0, up: 0)
        }
        let elapsed = uptime - previous.uptime
        var down = 0.0, up = 0.0
        for (name, current) in interfaces {
            guard let old = previous.interfaces[name],
                  current.received >= old.received, current.sent >= old.sent else { continue }
            down += Double(current.received - old.received)
            up += Double(current.sent - old.sent)
        }
        return ActivitySample(cpu: cpuFraction(since: previous), down: down / elapsed, up: up / elapsed)
    }

    private func cpuFraction(since previous: ActivitySnapshot) -> Double {
        guard let ticks, let old = previous.ticks, ticks.count == Int(CPU_STATE_MAX),
              old.count == ticks.count else { return 0 }
        var total = 0.0, busy = 0.0
        for i in ticks.indices {
            guard ticks[i] >= old[i] else { return 0 }
            let delta = Double(ticks[i] - old[i])
            total += delta
            if i != Int(CPU_STATE_IDLE) { busy += delta }
        }
        return total > 0 ? busy / total : 0
    }
}

final class ActivitySampler {
    private var previous: ActivitySnapshot?

    func sample() -> ActivitySample {
        let current = ActivitySnapshot(uptime: ProcessInfo.processInfo.systemUptime,
                                       ticks: cpuTicks(), interfaces: traffic())
        defer { previous = current }
        return current.sample(since: previous)
    }

    private func cpuTicks() -> [UInt32]? {
        let host = mach_host_self()
        defer { mach_port_deallocate(mach_task_self_, host) }
        var load = host_cpu_load_info_data_t()
        let words = MemoryLayout.size(ofValue: load) / MemoryLayout<integer_t>.size
        var count = mach_msg_type_number_t(words)
        let status = withUnsafeMutablePointer(to: &load) { pointer in
            pointer.withMemoryRebound(to: integer_t.self, capacity: words) {
                host_statistics(host, HOST_CPU_LOAD_INFO, $0, &count)
            }
        }
        guard status == KERN_SUCCESS, count == words else { return nil }
        let ticks = load.cpu_ticks
        return [ticks.0, ticks.1, ticks.2, ticks.3]
    }

    private func traffic() -> [String: ActivitySnapshot.Traffic] {
        var head: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&head) == 0, let first = head else { return [:] }
        defer { freeifaddrs(first) }
        var result: [String: ActivitySnapshot.Traffic] = [:]
        let active = UInt32(IFF_UP | IFF_RUNNING)
        var cursor = head
        while let entry = cursor?.pointee {
            cursor = entry.ifa_next
            guard entry.ifa_addr?.pointee.sa_family == sa_family_t(AF_LINK),
                  entry.ifa_flags & (active | UInt32(IFF_LOOPBACK)) == active,
                  let data = entry.ifa_data else { continue }
            let name = String(cString: entry.ifa_name)
            guard name.hasPrefix("en") else { continue }
            let counters = data.assumingMemoryBound(to: if_data.self).pointee
            result[name] = .init(received: counters.ifi_ibytes, sent: counters.ifi_obytes)
        }
        return result
    }
}
