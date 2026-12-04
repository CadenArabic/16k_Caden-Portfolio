import SwiftData
import SwiftUI

struct StudyRun: Identifiable {
    let id = UUID()
    let cards: [Card]
}

struct DeckDetailView: View {
    @Environment(\.modelContext) private var context
    @Bindable var deck: Deck
    @State private var addingCard = false
    @State private var editingCard: Card?
    @State private var studyRun: StudyRun?

    var body: some View {
        List {
            Section {
                Button {
                    studyRun = StudyRun(cards: deck.dueCards)
                } label: {
                    Label("Study due cards (\(deck.dueCards.count))", systemImage: "play.fill")
                }
                .disabled(deck.dueCards.isEmpty)

                Button {
                    studyRun = StudyRun(cards: deck.cards)
                } label: {
                    Label("Study all cards (\(deck.cards.count))", systemImage: "shuffle")
                }
                .disabled(deck.cards.isEmpty)
            }

            Section("Cards") {
                if deck.cards.isEmpty {
                    Text("No cards yet. Tap + to add one.")
                        .foregroundStyle(.secondary)
                }
                ForEach(deck.sortedCards) { card in
                    Button {
                        editingCard = card
                    } label: {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(card.front).foregroundStyle(.primary)
                            Text(card.back)
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                        }
                    }
                }
                .onDelete { offsets in
                    let cards = deck.sortedCards
                    for index in offsets { context.delete(cards[index]) }
                }
            }
        }
        .navigationTitle(deck.name)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            Button {
                addingCard = true
            } label: {
                Label("Add Card", systemImage: "plus")
            }
        }
        .sheet(isPresented: $addingCard) {
            CardEditor(deck: deck, card: nil)
        }
        .sheet(item: $editingCard) { card in
            CardEditor(deck: deck, card: card)
        }
        .fullScreenCover(item: $studyRun) { run in
            StudyView(cards: run.cards, tint: deck.color)
        }
    }
}

struct CardEditor: View {
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    let deck: Deck
    let card: Card?
    @State private var front = ""
    @State private var back = ""
    @FocusState private var frontFocused: Bool

    private var isValid: Bool {
        !front.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && !back.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Front (question)") {
                    TextField("What is photosynthesis?", text: $front, axis: .vertical)
                        .lineLimit(2...6)
                        .focused($frontFocused)
                }
                Section("Back (answer)") {
                    TextField("How plants turn light into energy", text: $back, axis: .vertical)
                        .lineLimit(2...6)
                }
                if card == nil {
                    Section {
                        Button("Save and add another") {
                            save()
                            front = ""
                            back = ""
                            frontFocused = true
                        }
                        .disabled(!isValid)
                    }
                }
            }
            .navigationTitle(card == nil ? "New Card" : "Edit Card")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") {
                        save()
                        dismiss()
                    }
                    .disabled(!isValid)
                }
            }
            .onAppear {
                if let card {
                    front = card.front
                    back = card.back
                } else {
                    frontFocused = true
                }
            }
        }
    }

    private func save() {
        let newFront = front.trimmingCharacters(in: .whitespacesAndNewlines)
        let newBack = back.trimmingCharacters(in: .whitespacesAndNewlines)
        if let card {
            card.front = newFront
            card.back = newBack
        } else {
            let newCard = Card(front: newFront, back: newBack)
            newCard.deck = deck
            context.insert(newCard)
        }
    }
}
