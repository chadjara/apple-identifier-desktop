import SwiftUI
import WebKit

private enum Mode: String {
    case system, light, dark
    var style: UIUserInterfaceStyle {
        switch self {
        case .system: return .unspecified
        case .dark: return .dark
        case .light: return .light
        }
    }
}

final class AppearanceBridge: NSObject, WKScriptMessageHandler {
    private let key = "techIdentifier.appearance.v1"
    private weak var web: WKWebView?
    private weak var probe: LayoutProbe?
    private var saved: Mode? {
        UserDefaults.standard.string(forKey: key).flatMap(Mode.init(rawValue:))
    }

    func attach(_ web: WKWebView) {
        self.web = web
        probe = LayoutProbe(web: web)
        web.configuration.userContentController.add(self, name: "appearance")
        updateChrome(saved ?? .system)
        web.evaluateJavaScript("window.techAppearanceReady?.()", completionHandler: nil)
    }

    private func updateChrome(_ mode: Mode) {
        guard let web = web else { return }
        web.window?.overrideUserInterfaceStyle = mode.style
        web.overrideUserInterfaceStyle = mode.style
        let paper = UIColor { traits in
            traits.userInterfaceStyle == .dark
                ? UIColor(red: 16/255, green: 26/255, blue: 40/255, alpha: 1)
                : UIColor(red: 248/255, green: 250/255, blue: 1, alpha: 1)
        }
        web.backgroundColor = paper
        web.scrollView.backgroundColor = paper
        web.underPageBackgroundColor = paper
    }

    // The control and its hit area live in one layout in the web view. Send
    // SwiftUI's spring once on startup, independent of scroll and text size.
    private var springSamples: [Double] {
        if #available(iOS 17.0, *) {
            let spring = Spring(response: 0.4, dampingRatio: 0.83)
            return (0...24).map { i in
                spring.value(fromValue: 0.0, toValue: 1.0, initialVelocity: 0.0, time: Double(i) / 60)
            }
        }
        return []
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let data = message.body as? [String:Any],
              let event = data["event"] as? String,
              let selection = Mode(rawValue: data["mode"] as? String ?? "") else { return }
        switch event {
        case "restore":
            let mode = saved ?? selection
            if saved == nil { UserDefaults.standard.set(mode.rawValue, forKey: key) }
            updateChrome(mode)
            probe?.publish(force: true)
            web?.evaluateJavaScript("window.techAppearance?.('\(mode.rawValue)',\(springSamples))", completionHandler: nil)
        case "select":
            if saved != selection {
                UserDefaults.standard.set(selection.rawValue, forKey: key)
                UISelectionFeedbackGenerator().selectionChanged()
            }
            updateChrome(selection)
        default: break
        }
    }
}

// This transparent sibling tracks the web view's actual window, including
// split-screen and rotation. It never receives touches or accessibility focus.
private final class LayoutProbe: UIView {
    private weak var web: WKWebView?
    private var last = ""

    init(web: WKWebView) {
        self.web = web
        super.init(frame: web.bounds)
        autoresizingMask = [.flexibleWidth, .flexibleHeight]
        isUserInteractionEnabled = false
        accessibilityElementsHidden = true
        web.addSubview(self)
        for name in [UIContentSizeCategory.didChangeNotification,
                     UIAccessibility.boldTextStatusDidChangeNotification,
                     UIAccessibility.darkerSystemColorsStatusDidChangeNotification,
                     UIAccessibility.reduceTransparencyStatusDidChangeNotification] {
            NotificationCenter.default.addObserver(self, selector: #selector(refresh), name: name, object: nil)
        }
    }
    required init?(coder: NSCoder) { fatalError("Programmatic view") }
    @objc private func refresh() { setNeedsLayout() }
    override func safeAreaInsetsDidChange() { super.safeAreaInsetsDidChange(); refresh() }
    override func didMoveToWindow() { super.didMoveToWindow(); refresh() }
    override func traitCollectionDidChange(_ previous: UITraitCollection?) {
        super.traitCollectionDidChange(previous)
        refresh()
    }
    override func layoutSubviews() { super.layoutSubviews(); publish() }

    func publish(force: Bool = false) {
        guard let web = web, let window = web.window else { return }
        let safe = web.convert(window.safeAreaLayoutGuide.layoutFrame, from: window)
        let bounds = web.bounds
        let edges = [safe.minY - bounds.minY, bounds.maxX - safe.maxX,
                     bounds.maxY - safe.maxY, safe.minX - bounds.minX].map { max(0, ceil($0)) }
        let scale = UIFont.preferredFont(forTextStyle: .body, compatibleWith: web.traitCollection).pointSize / 17
        let bold = UIAccessibility.isBoldTextEnabled || web.traitCollection.legibilityWeight == .bold
        let contrast = UIAccessibility.isDarkerSystemColorsEnabled || web.traitCollection.accessibilityContrast == .high
        let solid = UIAccessibility.isReduceTransparencyEnabled
        let payload = "window.techLayout?.(\(edges),\(scale),\(bold),\(contrast),\(solid))"
        guard force || payload != last else { return }
        last = payload
        web.evaluateJavaScript(payload, completionHandler: nil)
    }
}
