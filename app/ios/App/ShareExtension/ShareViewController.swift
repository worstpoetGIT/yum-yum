import UIKit
import UniformTypeIdentifiers

// "Yum Yum" in the iPhone share sheet: takes the shared link (YouTube, Instagram, a recipe page) and opens the app
// with yumyum://share?u=<link>, where the read starts by itself. Nothing is stored here and nothing is sent anywhere.
class ShareViewController: UIViewController {
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        findLink { [weak self] link in
            DispatchQueue.main.async { self?.hand(link) }
        }
    }

    /** The first web link in what was shared: a URL item, or a link inside shared text ("Watch this! https://youtu.be/..."). */
    private func findLink(_ done: @escaping (String?) -> Void) {
        let providers = (extensionContext?.inputItems as? [NSExtensionItem] ?? []).flatMap { $0.attachments ?? [] }
        let url = UTType.url.identifier, text = UTType.plainText.identifier
        if let p = providers.first(where: { $0.hasItemConformingToTypeIdentifier(url) }) {
            p.loadItem(forTypeIdentifier: url, options: nil) { item, _ in done((item as? URL)?.absoluteString ?? (item as? String)) }
        } else if let p = providers.first(where: { $0.hasItemConformingToTypeIdentifier(text) }) {
            p.loadItem(forTypeIdentifier: text, options: nil) { item, _ in
                let s = (item as? String) ?? ""
                let found = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue)
                    .firstMatch(in: s, range: NSRange(s.startIndex..., in: s))?.url?.absoluteString
                done(found)
            }
        } else { done(nil) }
    }

    private func hand(_ link: String?) {
        guard let link = link,
              let q = link.addingPercentEncoding(withAllowedCharacters: .alphanumerics),
              let open = URL(string: "yumyum://share?u=\(q)") else {
            return say("No link found", "Share a YouTube video, an Instagram reel or a recipe page.")
        }
        // An extension may not call UIApplication's open() by name: walk up the responder chain to the app and call
        // openURL:options:completionHandler: on it dynamically (the usual way share extensions open their app).
        let sel = NSSelectorFromString("openURL:options:completionHandler:")
        var r: UIResponder? = self
        while let next = r {
            if next.isKind(of: UIApplication.self), next.responds(to: sel) {
                typealias OpenFn = @convention(c) (AnyObject, Selector, URL, NSDictionary, ((Bool) -> Void)?) -> Void
                let fn = unsafeBitCast(next.method(for: sel), to: OpenFn.self)
                fn(next, sel, open, NSDictionary(), { [weak self] _ in self?.extensionContext?.completeRequest(returningItems: nil) })
                return
            }
            r = next.next
        }
        // the app couldn't be opened from here: leave the link on the clipboard for the Paste button
        UIPasteboard.general.string = link
        say("Link copied", "Open Yum Yum and tap Paste.")
    }

    private func say(_ title: String, _ message: String) {
        let a = UIAlertController(title: title, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { [weak self] _ in self?.extensionContext?.completeRequest(returningItems: nil) })
        present(a, animated: true)
    }
}
