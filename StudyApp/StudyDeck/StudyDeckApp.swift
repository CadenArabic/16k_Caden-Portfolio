import SwiftData
import SwiftUI

@main
struct StudyDeckApp: App {
    var body: some Scene {
        WindowGroup {
            RootView()
        }
        .modelContainer(for: [Deck.self, Card.self, StudySession.self])
    }
}

struct RootView: View {
    @Environment(\.modelContext) private var context
    @State private var tab = UserDefaults.standard.integer(forKey: "startTab")

    var body: some View {
        TabView(selection: $tab) {
            DecksView()
                .tabItem { Label("Decks", systemImage: "rectangle.stack.fill") }
                .tag(0)
            TimerView()
                .tabItem { Label("Focus", systemImage: "timer") }
                .tag(1)
            StatsView()
                .tabItem { Label("Progress", systemImage: "chart.bar.fill") }
                .tag(2)
        }
        .task { seedSampleDeckIfNeeded() }
    }

    /// Gives a brand-new install one example deck so the app is not empty.
    private func seedSampleDeckIfNeeded() {
        let defaults = UserDefaults.standard
        guard !defaults.bool(forKey: "didSeedSample") else { return }
        defaults.set(true, forKey: "didSeedSample")

        let deck = Deck(name: "Sample: World Capitals", colorIndex: 0)
        context.insert(deck)
        let pairs = [
            ("France", "Paris"), ("Japan", "Tokyo"), ("Egypt", "Cairo"),
            ("Brazil", "Brasília"), ("Australia", "Canberra"), ("Canada", "Ottawa"),
        ]
        for (index, pair) in pairs.enumerated() {
            let card = Card(front: pair.0, back: pair.1)
            card.createdAt = Date().addingTimeInterval(Double(index))
            card.deck = deck
            context.insert(card)
        }
    }
}
