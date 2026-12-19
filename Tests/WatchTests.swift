import Foundation

@main
enum WatchTests {
    static func main() throws {
        let manager = FileManager.default
        let base = manager.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let logs = base.appendingPathComponent(".git/logs")
        try manager.createDirectory(at: logs, withIntermediateDirectories: true)
        defer { try? manager.removeItem(at: base) }
        let head = logs.appendingPathComponent("HEAD")
        try Data("abc def\tcommit: already counted\n".utf8).write(to: head)
        let stream = try FileHandle(forUpdating: head)
        defer { try? stream.close() }
        try stream.seekToEnd()
        var log = CommitLog(fd: stream.fileDescriptor)!
        assert(log.readNew(fd: stream.fileDescriptor) == 0)
        try stream.write(contentsOf: Data("a b\tcheckout: moving to main\nb c\tcommit: hello\nc d\tcomm".utf8))
        assert(log.readNew(fd: stream.fileDescriptor) == 1)
        try stream.write(contentsOf: Data("it (amend): new\nd e\tcommit (initial): subject\n".utf8))
        assert(log.readNew(fd: stream.fileDescriptor) == 2)
        try stream.truncate(atOffset: 0)
        assert(log.readNew(fd: stream.fileDescriptor) == 0)
        try stream.seekToEnd()
        let partial = base.appendingPathComponent("file.zip.crdownload")
        try Data().write(to: partial)
        let original = try ActivityWatch.files(base)
        assert(original.isEmpty)
        var commits = 0
        var arrivals = 0
        let git = ActivityWatch(directory: base, kind: .git) { commits += $0 ?? -1 }
        let folder = ActivityWatch(directory: base, kind: .folder) { arrivals += $0 ?? -1 }
        assert(git != nil && folder != nil)
        try stream.write(contentsOf: Data("b c\tcommit: milestone\n".utf8))
        try manager.moveItem(at: partial, to: base.appendingPathComponent("file.zip"))
        try withExtendedLifetime((git, folder)) {
            let deadline = Date().addingTimeInterval(3)
            while Date() < deadline && (commits == 0 || arrivals == 0) {
                RunLoop.current.run(until: Date().addingTimeInterval(0.02))
            }
            assert(commits == 1 && arrivals == 1, "Expected one commit and one arrival, got \(commits) and \(arrivals)")
            let old = try Data(contentsOf: head)
            try old.write(to: head, options: .atomic)
            let replacement = try FileHandle(forWritingTo: head)
            defer { try? replacement.close() }
            try replacement.seekToEnd()
            let replacementDeadline = Date().addingTimeInterval(3)
            while Date() < replacementDeadline && commits == 1 {
                RunLoop.current.run(until: Date().addingTimeInterval(0.05))
                try replacement.write(contentsOf: Data("c d\tcommit: after rotation\n".utf8))
                RunLoop.current.run(until: Date().addingTimeInterval(0.05))
            }
            assert(commits == 2, "Git monitoring stopped or replayed commits after HEAD replacement: \(commits)")
        }
        let linked = base.appendingPathComponent("linked")
        try manager.createDirectory(at: linked, withIntermediateDirectories: false)
        try manager.createSymbolicLink(at: linked.appendingPathComponent(".git"), withDestinationURL: base.appendingPathComponent(".git"))
        assert(ActivityWatch(directory: linked, kind: .git) { _ in } == nil)
        print("Watcher checks passed: reflog append, partial records, reset, real file events, temporary downloads, symlink rejection")
    }
}
