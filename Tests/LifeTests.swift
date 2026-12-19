@main
enum LifeTests {
    static func main() {
        func check(_ seconds: Int, _ commits: Int, _ level: Int, _ progress: Int) {
            let growth = TownGrowth(activeSeconds: seconds, commits: commits)
            assert(growth.level == level && growth.progress == progress)
        }

        check(0, 0, 0, 0)
        check(599, 0, 0, 90)
        check(600, 1, 1, 50)
        for (index, minutes) in [10, 30, 90, 180, 360].enumerated() {
            let before = TownGrowth(activeSeconds: minutes * 60 - 1, commits: 0)
            assert(before.level == index && before.progress < 100)
            let progress = index == 4 ? 100 : 0
            check(minutes * 60, 0, index + 1, progress)
            check(0, minutes / 10, index + 1, progress)
        }
        check(.min, .min, 0, 0)
        check(.min, 1, 1, 0)
        check(600, .min, 1, 0)
        check(.max, .max, 5, 100)
        check(0, .max, 5, 100)
        check(.max, 0, 5, 100)

        for id in ["com.apple.dt.Xcode", "com.jetbrains.intellij", "com.microsoft.VSCode", "com.apple.Terminal"] {
            assert(LifeSignals.isCodingApp(id))
        }
        assert(!LifeSignals.isCodingApp(nil))
        assert(!LifeSignals.isCodingApp("com.apple.Safari"))
        assert(!LifeSignals.isCodingApp("com.microsoft.VSCode.unlisted"))
    }
}
