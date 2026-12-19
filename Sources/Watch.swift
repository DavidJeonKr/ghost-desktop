import Foundation

struct CommitLog {
    private var offset: off_t
    private var partial = Data()

    init?(fd: Int32) {
        var info = stat()
        guard fstat(fd, &info) == 0, info.st_mode & S_IFMT == S_IFREG else { return nil }
        offset = info.st_size
    }

    mutating func readNew(fd: Int32) -> Int? {
        var info = stat()
        guard fstat(fd, &info) == 0 else { return nil }
        if info.st_size < offset || info.st_size - offset > 262144 {
            offset = info.st_size
            partial.removeAll()
            return 0
        }
        guard info.st_size > offset else { return 0 }
        var buffer = [UInt8](repeating: 0, count: Int(info.st_size - offset))
        let length = pread(fd, &buffer, buffer.count, offset)
        guard length > 0 else { return nil }
        offset += off_t(length)
        partial.append(contentsOf: buffer.prefix(length))
        var count = 0
        while let end = partial.firstIndex(of: 10) {
            let line = partial[..<end]
            if let tab = line.firstIndex(of: 9) {
                let action = line[(tab + 1)...].prefix(32)
                if action.starts(with: "commit:".utf8) || action.starts(with: "commit (".utf8) { count += 1 }
            }
            partial.removeSubrange(...end)
        }
        if partial.count > 262144 { partial.removeAll() }
        return count
    }
}

final class ActivityWatch {
    enum Kind { case git, folder }
    private let queue = DispatchQueue(label: "lab.zeroj.activity", qos: .utility)
    private let receive: (Int?) -> Void
    private var source: DispatchSourceFileSystemObject?
    private var logs: Int32 = -1

    static func files(_ directory: URL) throws -> Set<String> {
        let entries = try FileManager.default.contentsOfDirectory(at: directory, includingPropertiesForKeys: [.isRegularFileKey, .isSymbolicLinkKey], options: .skipsHiddenFiles)
        return Set(entries.compactMap { entry in
            guard !["crdownload", "part", "download", "tmp", "partial"].contains(entry.pathExtension.lowercased()),
                  let values = try? entry.resourceValues(forKeys: [.isRegularFileKey, .isSymbolicLinkKey]),
                  values.isRegularFile == true, values.isSymbolicLink != true else { return nil }
            return entry.lastPathComponent
        })
    }

    init?(directory: URL, kind: Kind, receive: @escaping (Int?) -> Void) {
        self.receive = receive
        var fd = open(directory.path, O_EVTONLY | O_DIRECTORY | O_NOFOLLOW | O_CLOEXEC)
        guard fd >= 0 else { return nil }
        switch kind {
        case .git:
            for component in [".git", "logs"] {
                let next = openat(fd, component, O_EVTONLY | O_DIRECTORY | O_NOFOLLOW | O_CLOEXEC)
                close(fd)
                guard next >= 0 else { return nil }
                fd = next
            }
            logs = fd
            guard watchHead() else { return nil }
        case .folder:
            guard var previous = try? Self.files(directory) else { close(fd); return nil }
            observe(fd) {
                guard let current = try? Self.files(directory) else { return nil }
                let added = current.subtracting(previous).count
                previous = current
                return added
            }
        }
    }

    private func watchHead() -> Bool {
        let fd = openat(logs, "HEAD", O_EVTONLY | O_NOFOLLOW | O_CLOEXEC)
        guard fd >= 0 else { return false }
        var watched = stat()
        guard var log = CommitLog(fd: fd), fstat(fd, &watched) == 0 else { close(fd); return false }
        observe(fd) { [logs] in
            let file = openat(logs, "HEAD", O_RDONLY | O_NONBLOCK | O_NOFOLLOW | O_CLOEXEC)
            guard file >= 0 else { return nil }
            defer { close(file) }
            var current = stat()
            guard fstat(file, &current) == 0 else { return nil }
            guard current.st_dev == watched.st_dev, current.st_ino == watched.st_ino else { return 0 }
            return log.readNew(fd: file)
        }
        return true
    }

    private func observe(_ fd: Int32, readChanges: @escaping () -> Int?) {
        let events = DispatchSource.makeFileSystemObjectSource(fileDescriptor: fd, eventMask: [.write, .delete, .rename, .revoke], queue: queue)
        source = events
        events.setCancelHandler { close(fd) }
        events.setEventHandler { [weak self] in
            guard let self, let source = self.source, !source.isCancelled else { return }
            let flags = source.data
            let stopped = !flags.intersection([.delete, .rename, .revoke]).isEmpty
            if stopped {
                source.cancel()
                if self.logs >= 0 && !flags.contains(.revoke) && self.watchHead() { return }
            }
            let count = stopped ? nil : readChanges()
            if count == 0 { return }
            if count == nil { source.cancel() }
            DispatchQueue.main.async { [weak self] in
                self?.receive(count)
            }
        }
        events.resume()
    }

    deinit {
        source?.cancel()
        if logs >= 0 { close(logs) }
    }
}
