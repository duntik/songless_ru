// Runs App.cs on a computer against the stand-in Tizen types and checks how the shell reacts to the page:
// injection, the message queue, «Назад», language, errors. dotnet run -c Release -- <res dir>
using System;
using System.Collections;
using System.IO;
using System.Linq;
using System.Reflection;
using Tizen.NUI;
using Tizen.NUI.BaseComponents;

public static class StubMain
{
    static int fails;
    static void Check(bool ok, string what) { Console.WriteLine((ok ? "ok   " : "FAIL ") + what); if (!ok) fails++; }

    static object F(object o, string name) => o.GetType().GetField(name, BindingFlags.NonPublic | BindingFlags.Instance).GetValue(o);

    public static int Main(string[] a)
    {
        var res = a.Length > 0 ? a[0] : "../../build/res";
        var data = Path.Combine(Path.GetTempPath(), "songless-stub-" + Guid.NewGuid().ToString("N").Substring(0, 6));
        Directory.CreateDirectory(data);
        Songless.Site.Base = "http://127.0.0.1:9";   // no requests to the real site from the tests
        var app = new Songless.App();
        app.DirectoryInfo.Data = data;
        app.DirectoryInfo.Resource = res;
        app.Run(new string[0]);

        var web = (WebView)F(app, "web");
        var splash = (View)F(app, "splash");
        var nav = (Songless.Nav)F(app, "nav");
        var keep = (IList)F(app, "keep");
        var timer = keep.OfType<Tizen.NUI.Timer>().FirstOrDefault();
        string local = Songless.Http.LocalBase;
        Check(web != null, "WebView created");
        Check(Window.Instance.Children.Last() == splash, "splash is above the WebView");
        Check(splash.Visible, "splash shown at start");
        Check(web.Loaded.FirstOrDefault() == local + "/", "starts with the local menu: " + web.Loaded.FirstOrDefault());
        Check(web.Settings.JavaScriptEnabled, "JavaScript enabled by reflection");
        Check(timer != null, "NUI timer hooked by reflection");
        Check(web.Handlers.ContainsKey("tvshell"), "bridge handler added");

        // page answers "1": our code is there
        web.Answer = js => "1";
        timer.Fire();
        Check((bool)F(app, "bundleAlive"), "probe '1' -> code alive");
        web.Post("{\"id\":\"x:1\",\"action\":\"ready\"}");
        Check(!splash.Visible, "'ready' hides the splash");

        // navigation to the game: site URL, splash again
        web.Post("{\"id\":\"x:2\",\"action\":\"nav\",\"url\":\"" + local + "/play?mode=daily\"}");
        Check(web.Loaded.Last() == "https://songless.ru/play?mode=daily", "local /play -> site: " + web.Loaded.Last());
        Check(splash.Visible, "splash shown while the game loads");

        // the new page has no code yet: the shell injects it
        int before = web.Evaluated.Count;
        web.Answer = js => js.Contains("__tvDrain") ? "0" : "";
        timer.Fire();
        Check(web.Evaluated.Skip(before).Any(js => js.StartsWith("window.__tvShell=") && js.Contains("window.__tv")), "probe '0' -> app code injected");
        var injected = web.Evaluated.Last(js => js.StartsWith("window.__tvShell="));
        Check(injected.Contains("\"lang\":\"ru\"") && injected.Contains("\"local\":\"" + local + "\""), "shell info in the injected code");

        // a JSON-quoted answer and the message queue: «back» from the game -> menu
        System.Threading.Thread.Sleep(500);
        web.Answer = js => js.Contains("__tvDrain") ? "\"[{\\\"id\\\":\\\"y:1\\\",\\\"action\\\":\\\"back\\\"}]\"" : "";
        timer.Fire();
        Check(web.Loaded.Last() == local + "/", "queued 'back' -> menu: " + web.Loaded.Last());
        int n = web.Loaded.Count;
        web.Post("{\"id\":\"y:1\",\"action\":\"back\"}");
        Check(web.Loaded.Count == n && !app.Exited, "same message id twice is ignored");

        // Back pressed while the page has no code: the shell goes back itself
        web.Post("{\"id\":\"x:3\",\"action\":\"nav\",\"url\":\"https://songless.ru/battle\"}");
        Check(web.Loaded.Last() == "https://songless.ru/battle", "site page loads from the site");
        Window.Instance.Press("XF86Back");
        Check(web.Loaded.Last() == local + "/", "Back on a page without code -> previous page");

        // keys go to the page by name
        web.Answer = js => "1"; timer.Fire();
        Window.Instance.Press("Left");
        Check(web.Evaluated.Last().Contains("__shellKey(\"Left\")"), "key forwarded to the page");

        // the site moves itself to its own main page -> our menu
        web.Post("{\"id\":\"x:4\",\"action\":\"nav\",\"url\":\"https://songless.ru/play?mode=playlist&id=1\"}");
        web.ChangeUrl("https://songless.ru/");
        Check(web.Loaded.Last() == local + "/", "site '/' -> app menu: " + web.Loaded.Last());

        // the site changes its address itself (replaceState): top of the list follows
        web.Post("{\"id\":\"x:5\",\"action\":\"nav\",\"url\":\"https://songless.ru/play?mode=daily\"}");
        web.ChangeUrl("https://songless.ru/play?mode=daily&t=2");
        Check(nav.Current == "https://songless.ru/play?mode=daily&t=2", "url change replaces the top: " + nav.Current);

        // language
        web.Post("{\"id\":\"x:6\",\"action\":\"lang\",\"lang\":\"en\"}");
        Check(File.Exists(Path.Combine(data, "prefs.json")) && File.ReadAllText(Path.Combine(data, "prefs.json")).Contains("en"), "language saved");
        Check(web.Loaded.Last() == "https://songless.ru/play?mode=daily&t=2", "language change reloads the page");
        web.Answer = js => js.Contains("__tvDrain") ? "0" : "";
        System.Threading.Thread.Sleep(450);
        timer.Fire();
        Check(web.Evaluated.Last().Contains("\"lang\":\"en\""), "new language goes to the page");

        // proxy failure -> menu from the site
        web.Answer = js => "1";
        web.Post("{\"id\":\"x:7\",\"action\":\"back\"}");
        Check(web.Loaded.Last() == local + "/", "back to the menu");
        web.Post("{\"id\":\"x:8\",\"action\":\"proxyFail\",\"path\":\"/api/playlists/catalog?sort=trending\"}");
        Check(nav.MenuOnSite && web.Loaded.Last() == "https://songless.ru/", "proxyFail -> menu on the site: " + web.Loaded.Last());

        // network error -> error screen; OK retries, Back exits
        web.FailLoad(WebPageLoadError.ErrorCode.Canceled);
        Check(!(bool)F(app, "errorOn"), "a cancelled load is not an error");
        web.FailLoad(WebPageLoadError.ErrorCode.CantConnect);
        Check((bool)F(app, "errorOn") && splash.Visible, "cannot connect -> error screen");
        n = web.Loaded.Count;
        Window.Instance.Press("Return");
        Check(web.Loaded.Count == n + 1 && !(bool)F(app, "errorOn"), "OK on the error screen retries");
        web.FailLoad(WebPageLoadError.ErrorCode.CantLookupHost);
        Window.Instance.Press("XF86Back");
        Check(app.Exited, "Back on the error screen exits");

        // Back from the menu exits
        var app2Exit = nav.Back() == null;
        Check(app2Exit, "menu is the bottom of the Back list");

        Console.WriteLine(fails == 0 ? "ALL OK" : fails + " FAILED");
        try { Directory.Delete(data, true); } catch { }
        return fails == 0 ? 0 : 1;
    }
}
