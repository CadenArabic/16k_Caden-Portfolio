import Foundation
import SwiftData
import SwiftUI

@Model
final class Deck {
    var name: String
    var colorIndex: Int
    var createdAt: Date
    @Relationship(deleteRule: .cascade, inverse: \Card.deck) var cards: [Card] = []

    init(name: String, colorIndex: Int = 0) {
        self.name = name
        self.colorIndex = colorIndex
        self.createdAt = .now
    }
}

extension Deck {
    static let palette: [Color] = [.blue, .purple, .pink, .orange, .green, .teal]

    var color: Color { Deck.palette[abs(colorIndex) % Deck.palette.count] }
    var dueCards: [Card] { cards.filter { $0.dueDate <= .now } }
    var sortedCards: [Card] { cards.sorted { $0.createdAt < $1.createdAt } }
}

@Model
final class Card {
    var front: String
    var back: String
    /// Leitner box: 0 = new or missed, 5 = well known.
    var box: Int
    var dueDate: Date
    var createdAt: Date
    var deck: Deck?

    init(front: String, back: String) {
        self.front = front
        self.back = back
        self.box = 0
        self.dueDate = .now
        self.createdAt = .now
    }

    /// Spaced repetition: each correct answer doubles the wait before the card comes back.
    func answer(correct: Bool) {
        if correct {
            box = min(box + 1, 5)
            let days = [1, 1, 2, 4, 8, 16][box]
            dueDate = Calendar.current.date(byAdding: .day, value: days, to: .now) ?? .now
        } else {
            box = 0
            dueDate = Date().addingTimeInterval(10 * 60)
        }
    }
}

@Model
final class StudySession {
    var date: Date
    var seconds: Int
    var cardsReviewed: Int
    /// "focus" for timer sessions, "cards" for flashcard sessions.
    var kind: String

    init(seconds: Int, cardsReviewed: Int, kind: String) {
        self.date = .now
        self.seconds = seconds
        self.cardsReviewed = cardsReviewed
        self.kind = kind
    }
}
