import UIKit
import Capacitor

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    private var sceneWatch: NSObjectProtocol?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        sceneWatch = NotificationCenter.default.addObserver(
            forName: UIScene.willConnectNotification,
            object: nil,
            queue: nil
        ) { [weak self] notice in
            guard let windowScene = notice.object as? UIWindowScene else { return }
            self?.showGame(in: windowScene)
        }
        return true
    }

    func application(
        _ application: UIApplication,
        configurationForConnecting connectingSceneSession: UISceneSession,
        options: UIScene.ConnectionOptions
    ) -> UISceneConfiguration {
        UISceneConfiguration(name: nil, sessionRole: connectingSceneSession.role)
    }

    private func showGame(in windowScene: UIWindowScene) {
        let window = UIWindow(windowScene: windowScene)
        let game = GameViewController()
        window.rootViewController = game
        window.makeKeyAndVisible()
        self.window = window
        game.putLaunchPictureBehind(in: window)
    }
}
