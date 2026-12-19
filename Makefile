APP := build/Ghost Desktop.app
CONTENTS := $(APP)/Contents
SWIFT := swiftc -swift-version 5 -target $(shell uname -m)-apple-macosx14.0

.PHONY: app run test
app:
	plutil -lint Info.plist
	mkdir -p "$(CONTENTS)/MacOS" "$(CONTENTS)/Resources/City"
	$(SWIFT) -O Sources/*.swift -o "$(CONTENTS)/MacOS/GhostDesktop"
	cp Info.plist "$(CONTENTS)/"
	cp City/index.html City/style.css City/engine.js City/panel.js City/scene.js "$(CONTENTS)/Resources/City/"
	codesign --force --sign - "$(APP)"
	codesign --verify --strict "$(APP)"

run: app
	open "$(APP)"

test:
	mkdir -p build
	$(SWIFT) Sources/Activity.swift Tests/ActivityTests.swift -o build/activity-tests
	build/activity-tests
	$(SWIFT) Sources/Watch.swift Tests/WatchTests.swift -o build/watch-tests
	build/watch-tests
	$(SWIFT) Sources/Environment.swift Tests/EnvironmentTests.swift -o build/environment-tests
	build/environment-tests
	$(SWIFT) Sources/Life.swift Tests/LifeTests.swift -o build/life-tests
	build/life-tests
	$(SWIFT) Sources/Weather.swift Tests/WeatherTests.swift -o build/weather-tests
	build/weather-tests
	node --test Tests/*.test.mjs
