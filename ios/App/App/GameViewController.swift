import UIKit
import Capacitor

final class GameViewController: CAPBridgeViewController {
    private static let secondsUntilSolid = 1.0
    private weak var launchPicture: UIImageView?
    private var loadingWatch: NSKeyValueObservation?
    private var wasLandscape = false

    private var isLandscape: Bool {
        view.bounds.width > view.bounds.height
    }

    override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        .landscape
    }

    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge {
        .all
    }

    @available(iOS 26.0, *)
    override var prefersInterfaceOrientationLocked: Bool {
        isLandscape
    }

    override func capacitorDidLoad() {
        guard let webView else { return }
        let pageColor = webView.backgroundColor
        webView.isOpaque = false
        webView.backgroundColor = .clear
        webView.scrollView.backgroundColor = .clear
        loadingWatch = webView.observe(\.isLoading, options: [.new]) { [weak self] _, change in
            guard change.newValue == false else { return }
            DispatchQueue.main.asyncAfter(deadline: .now() + Self.secondsUntilSolid) {
                self?.makeWebViewSolid(with: pageColor)
            }
        }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        guard isLandscape != wasLandscape else { return }
        wasLandscape = isLandscape
        if #available(iOS 26.0, *) {
            setNeedsUpdateOfPrefersInterfaceOrientationLocked()
        }
    }

    private func makeWebViewSolid(with pageColor: UIColor?) {
        loadingWatch = nil
        webView?.backgroundColor = pageColor
        webView?.scrollView.backgroundColor = pageColor
        webView?.isOpaque = true
        launchPicture?.removeFromSuperview()
    }

    func putLaunchPictureBehind(in window: UIWindow) {
        let picture = UIImageView(image: UIImage(named: "Splash"))
        picture.frame = window.bounds
        picture.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        picture.contentMode = .scaleAspectFill
        picture.clipsToBounds = true
        window.insertSubview(picture, at: 0)
        launchPicture = picture
    }
}
