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

private final class AppearanceModel: ObservableObject {
    @Published var mode: Mode = .system
    var select: ((Mode) -> Void)?
}

private struct DayNightSwitch: View {
    @ObservedObject var model: AppearanceModel
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduce

    private var dark: Bool {
        model.mode == .system ? scheme == .dark : model.mode == .dark
    }

    private func choose(_ mode: Mode) {
        guard model.mode != mode else { return }
        UISelectionFeedbackGenerator().selectionChanged()
        model.select?(mode)
    }

    var body: some View {
        Button { choose(dark ? .light : .dark) } label: {
            ZStack {
                Capsule()
                    .fill(dark ? Color(red: 0.055, green: 0.11, blue: 0.27)
                               : Color(red: 1, green: 0.79, blue: 0.31))
                    .overlay(Capsule().stroke(dark ? Color.white.opacity(0.34) : Color.black.opacity(0.16)))
                    .frame(width: 66, height: 34)
                ZStack {
                    Circle().fill(dark ? Color(red: 0.22, green: 0.32, blue: 0.54)
                                       : Color(red: 1, green: 0.98, blue: 0.90))
                        .shadow(color: .black.opacity(0.17), radius: 2, y: 1)
                    Image(systemName: "sun.max.fill")
                        .foregroundColor(Color(red: 0.92, green: 0.55, blue: 0.015))
                        .opacity(dark ? 0 : 1)
                    Image(systemName: "moon.fill")
                        .foregroundColor(.white)
                        .opacity(dark ? 1 : 0)
                }
                .font(.system(size: 18, weight: .medium))
                .frame(width: 28, height: 28)
                .rotationEffect(.degrees(!reduce && !dark ? -180 : 0))
                .offset(x: dark ? 16 : -16)
            }
            .frame(width: 72, height: 44)
            .contentShape(Rectangle())
            .animation(reduce ? nil : .spring(response: 0.4, dampingFraction: 0.83), value: dark)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Dark mode")
        .accessibilityValue(model.mode == .system ? (dark ? "On, following system" : "Off, following system") : (dark ? "On" : "Off"))
        .accessibilityHint("Double tap to change appearance. Use actions to follow the system.")
        .accessibilityAction(named: "Follow System") { choose(.system) }
        .contextMenu {
            Button("Follow System") { choose(.system) }
        }
    }
}

final class AppearanceBridge: NSObject, WKScriptMessageHandler {
    private let key = "techIdentifier.appearance.v1"
    private let model = AppearanceModel()
    private weak var web: WKWebView?
    private weak var probe: LayoutProbe?
    private var host: UIHostingController<DayNightSwitch>?
    private var saved: Mode? {
        UserDefaults.standard.string(forKey: key).flatMap(Mode.init(rawValue:))
    }

    func attach(_ web: WKWebView) {
        self.web = web
        probe = LayoutProbe(web: web)
        model.mode = saved ?? .system
        model.select = { [weak self] mode in self?.apply(mode, animated: true) }
        let controller = UIHostingController(rootView: DayNightSwitch(model: model))
        host = controller
        controller.view.backgroundColor = .clear
        controller.view.isHidden = true
        web.nextController?.addChild(controller)
        web.scrollView.addSubview(controller.view)
        if let parent = controller.parent { controller.didMove(toParent: parent) }
        web.configuration.userContentController.add(self, name: "appearance")
        updateChrome(model.mode)
        web.evaluateJavaScript("window.techAppearanceReady?.()", completionHandler: nil)
    }

    private func updateChrome(_ mode: Mode) {
        guard let web = web else { return }
        web.window?.overrideUserInterfaceStyle = mode.style
        web.overrideUserInterfaceStyle = mode.style
        let paper = UIColor { traits in
            traits.userInterfaceStyle == .dark
                ? UIColor(red: 16/255, green: 26/255, blue: 40/255, alpha: 1)
                : UIColor(red: 247/255, green: 249/255, blue: 251/255, alpha: 1)
        }
        web.backgroundColor = paper
        web.scrollView.backgroundColor = paper
        web.underPageBackgroundColor = paper
    }

    private func apply(_ mode: Mode, animated: Bool) {
        UserDefaults.standard.set(mode.rawValue, forKey: key)
        model.mode = mode
        updateChrome(mode)
        web?.evaluateJavaScript("window.techAppearance?.('\\(mode.rawValue)',\\(animated))", completionHandler: nil)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let data = message.body as? [String:Any],
              let event = data["event"] as? String else { return }
        switch event {
        case "restore":
            probe?.publish(force: true)
            let legacy = Mode(rawValue: data["mode"] as? String ?? "") ?? .system
            apply(saved ?? legacy, animated: false)
        case "hide":
            host?.view.isHidden = true
        case "place":
            guard let scroll = web?.scrollView, let view = host?.view,
                  let x = data["x"] as? Double, let y = data["y"] as? Double,
                  x.isFinite, y.isFinite else { return }
            let zoom = scroll.zoomScale
            view.bounds = CGRect(x: 0, y: 0, width: 72, height: 44)
            view.center = CGPoint(x: CGFloat(x) * zoom, y: CGFloat(y) * zoom)
            view.transform = CGAffineTransform(scaleX: zoom, y: zoom)
            scroll.bringSubviewToFront(view)
            view.isHidden = false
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
