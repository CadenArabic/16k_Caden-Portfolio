import SwiftData
import SwiftUI

struct DecksView: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \Deck.createdAt) private var decks: [Deck]
    @State private var showingNewDeck = false

    var body: some View {
        NavigationStack {
            List {
                ForEach(decks) { deck in
                    NavigationLink(value: deck) {
                        DeckRow(deck: deck)
                    }
                }
                .onDelete { offsets in
                    for index in offsets { context.delete(decks[index]) }
                }
            }
            .overlay {
                if decks.isEmpty {
                    ContentUnavailableView(
                        "No decks yet",
                        systemImage: "rectangle.stack.badge.plus",
                        description: Text("Tap + to create your first deck of flashcards.")
                    )
                }
            }
            .navigationTitle("Decks")
            .navigationDestination(for: Deck.self) { deck in
                DeckDetailView(deck: deck)
            }
            .toolbar {
                Button {
                    showingNewDeck = true
                } label: {
                    Label("New Deck", systemImage: "plus")
                }
            }
            .sheet(isPresented: $showingNewDeck) {
                NewDeckSheet()
            }
        }
    }
}

struct DeckRow: View {
    let deck: Deck

    var body: some View {
        HStack(spacing: 12) {
            RoundedRectangle(cornerRadius: 8)
                .fill(deck.color.gradient)
                .frame(width: 40, height: 40)
                .overlay {
                    Image(systemName: "rectangle.stack.fill").foregroundStyle(.white)
                }
            VStack(alignment: .leading, spacing: 2) {
                Text(deck.name).font(.headline)
                Text("\(deck.cards.count) cards")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }
            Spacer()
            if !deck.dueCards.isEmpty {
                Text("\(deck.dueCards.count) due")
                    .font(.caption.weight(.semibold))
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(deck.color.opacity(0.15), in: Capsule())
                    .foregroundStyle(deck.color)
            }
        }
        .padding(.vertical, 4)
    }
}

struct NewDeckSheet: View {
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @State private var name = ""
    @State private var colorIndex = 0

    private var trimmedName: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }

    var body: some View {
        NavigationStack {
            Form {
                Section("Name") {
                    TextField("e.g. Biology – Chapter 4", text: $name)
                }
                Section("Color") {
                    HStack {
                        ForEach(Deck.palette.indices, id: \.self) { index in
                            Circle()
                                .fill(Deck.palette[index])
                                .frame(width: 34, height: 34)
                                .overlay {
                                    if index == colorIndex {
                                        Image(systemName: "checkmark")
                                            .font(.caption.bold())
                                            .foregroundStyle(.white)
                                    }
                                }
                                .frame(maxWidth: .infinity)
                                .onTapGesture { colorIndex = index }
                        }
                    }
                }
            }
            .navigationTitle("New Deck")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Create") {
                        context.insert(Deck(name: trimmedName, colorIndex: colorIndex))
                        dismiss()
                    }
                    .disabled(trimmedName.isEmpty)
                }
            }
        }
    }
}
