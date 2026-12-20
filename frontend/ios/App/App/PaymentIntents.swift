import AppIntents
import Capacitor
import Foundation
import UIKit

/**
 * The folder the actions share with the app, which reads it through `@capacitor/filesystem` in `lib/paymentFiles.ts`. `AppDelegate` keeps it out of iCloud backups unless the user opted in
 */
enum PaymentFiles {
    static var folder: URL {
        FileManager.default.urls(for: .libraryDirectory, in: .userDomainMask)[0].appendingPathComponent("Payments")
    }
    /**
     * One JSON file per queued payment
     */
    static var queue: URL { folder.appendingPathComponent("queue") }
    /**
     * The accounts the actions offer, which the app writes while it runs
     */
    static var accounts: URL { folder.appendingPathComponent("accounts.json") }
}

/**
 * An account of `PaymentFiles.accounts`, as `PaymentAccount` in `lib/payments.ts` writes it
 */
private struct StoredAccount: Decodable {
    let walletId: String
    let walletName: String
    let accountId: String
    let accountName: String
}

@available(iOS 16, *)
struct PaymentAccountEntity: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = TypeDisplayRepresentation(name: "iosShortcuts.parameters.account")
    static var defaultQuery = PaymentAccountQuery()

    /**
     * `other`, or the wallet's id and the account's id joined by a slash
     */
    var id: String
    var name: String
    var walletName: String?

    var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(title: "\(name)", subtitle: walletName.map { "\($0)" })
    }

    static let other = PaymentAccountEntity(id: "other", name: String(localized: "iosShortcuts.accounts.other"), walletName: nil)

    var walletId: String? { id == "other" ? nil : String(id.split(separator: "/")[0]) }
    var accountId: String? { id == "other" ? nil : id.split(separator: "/").last.map(String.init) }
}

@available(iOS 16, *)
struct PaymentAccountQuery: EntityQuery {
    private func stored() -> [PaymentAccountEntity] {
        guard let data = try? Data(contentsOf: PaymentFiles.accounts),
              let accounts = try? JSONDecoder().decode([StoredAccount].self, from: data)
        else { return [] }
        return accounts.map {
            PaymentAccountEntity(id: "\($0.walletId)/\($0.accountId)", name: $0.accountName, walletName: $0.walletName)
        }
    }

    // an automation keeps the account it was set up with, even once the app no longer lists it. The app then imports the payment into that wallet
    func entities(for identifiers: [String]) async throws -> [PaymentAccountEntity] {
        let known = stored()
        return identifiers.map { id in
            if id == "other" { return .other }
            return known.first { $0.id == id } ?? PaymentAccountEntity(id: id, name: String(localized: "iosShortcuts.accounts.unknown"), walletName: nil)
        }
    }

    func suggestedEntities() async throws -> [PaymentAccountEntity] {
        stored() + [.other]
    }

    func defaultResult() async -> PaymentAccountEntity? {
        stored().isEmpty ? .other : nil
    }
}

/**
 * A payment as `Payment` in `lib/payments.ts` reads it
 */
private struct StoredPayment: Encodable {
    let id: String
    let amount: String?
    let currency: String?
    let merchant: String?
    let card: String?
    let walletId: String?
    let accountId: String?
    let review: Bool
    let at: String
}

/**
 * Queue a payment for the app, which records it the next time it opens
 */
@available(iOS 16, *)
private func queuePayment(
    amount: String?, currency: String?, merchant: String?, card: String?,
    account: PaymentAccountEntity?, review: Bool
) throws {
    let id = UUID().uuidString.lowercased()
    let payment = StoredPayment(
        id: id,
        amount: amount,
        currency: currency,
        merchant: merchant,
        card: card,
        walletId: account?.walletId,
        accountId: account?.accountId,
        review: review,
        at: ISO8601DateFormatter().string(from: Date())
    )
    try FileManager.default.createDirectory(at: PaymentFiles.queue, withIntermediateDirectories: true)
    // written whole, so the app never reads half a file
    try JSONEncoder().encode(payment).write(to: PaymentFiles.queue.appendingPathComponent("\(id).json"), options: .atomic)
}

/**
 * Tell the web view that a payment was queued. An app that was already open, or that the Review action opened before writing the file, would not look at the queue otherwise
 */
@MainActor
private func announcePayment() {
    let bridge = UIApplication.shared.connectedScenes
        .compactMap { ($0 as? UIWindowScene)?.windows.first?.rootViewController as? CAPBridgeViewController }
        .first?.bridge
    // `plugins/payments.client.ts` listens for it
    bridge?.triggerWindowJSEvent(eventName: "nt1:payment")
}

@available(iOS 16, *)
struct AddPaymentIntent: AppIntent {
    static var title: LocalizedStringResource = "iosShortcuts.addPayment.title"
    static var description = IntentDescription("iosShortcuts.addPayment.description")
    static var openAppWhenRun = false

    @Parameter(title: "iosShortcuts.parameters.amount") var amount: String?
    @Parameter(title: "iosShortcuts.parameters.currency") var currency: String?
    @Parameter(title: "iosShortcuts.parameters.merchant") var merchant: String?
    @Parameter(title: "iosShortcuts.parameters.card") var card: String?
    @Parameter(title: "iosShortcuts.parameters.account") var account: PaymentAccountEntity?

    func perform() async throws -> some IntentResult {
        try queuePayment(amount: amount, currency: currency, merchant: merchant, card: card, account: account, review: false)
        await announcePayment()
        return .result()
    }
}

@available(iOS 16, *)
struct ReviewPaymentIntent: AppIntent {
    static var title: LocalizedStringResource = "iosShortcuts.reviewPayment.title"
    static var description = IntentDescription("iosShortcuts.reviewPayment.description")
    static var openAppWhenRun = true

    @Parameter(title: "iosShortcuts.parameters.amount") var amount: String?
    @Parameter(title: "iosShortcuts.parameters.currency") var currency: String?
    @Parameter(title: "iosShortcuts.parameters.merchant") var merchant: String?
    @Parameter(title: "iosShortcuts.parameters.card") var card: String?
    @Parameter(title: "iosShortcuts.parameters.account") var account: PaymentAccountEntity?

    @MainActor
    func perform() async throws -> some IntentResult {
        try queuePayment(amount: amount, currency: currency, merchant: merchant, card: card, account: account, review: true)
        announcePayment()
        return .result()
    }
}
