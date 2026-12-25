// «Сонглесс» для телевизоров Samsung (Tizen), версия на C# (.NET).
//
// Окно = WebView во весь экран + своя заставка поверх него (обычный View NUI).
//   * Меню, артисты и чемпионы — локальная страница с сервера оболочки (Http.cs): открывается сразу,
//     данные даёт Site.cs из кэша на диске и обновляет в фоне.
//   * Игра (/play) и остальные страницы открываются прямо с songless.ru, а оболочка вставляет в них
//     код приложения (res/web/tv.js) — тот же интерфейс для пульта, что и в версии .wgt.
//   * Связь страница -> C#: window.tvshell.postMessage(JSON) и, на всякий случай, очередь window.__tvq,
//     которую оболочка забирает сама. C# -> страница: EvaluateJavaScript.
//   * Список «Назад» ведёт оболочка (Nav.cs).
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Tizen.NUI;
using Tizen.NUI.BaseComponents;
using Path = System.IO.Path;

namespace Songless
{
    public class App : NUIApplication
    {
        public const string AppId = "org.duntik.songless";
        public const string Version = "3.0.0";
        const int FirstPort = 8830;

        WebView web;
        View splash;
        TextLabel logo, note;
        Nav nav;
        string lang = "ru", dataDir;
        float W = 1920, H = 1080;

        bool splashOn, errorOn, bundleAlive, probing;
        DateTime splashUntil, fastUntil, probeAt, finishedAt = DateTime.MinValue, injectAt = DateTime.MinValue, loadAt;
        int tick, unanswered;
        string loadingUrl;

        MethodInfo evalWithResult;     // WebView.EvaluateJavaScript(string, JavaScriptMessageHandler), если есть
        Type evalCallbackType;
        readonly List<object> keep = new List<object>();   // делегаты, которые держит натив
        readonly HashSet<string> seen = new HashSet<string>();
        readonly Queue<string> seenOrder = new Queue<string>();
        SynchronizationContext ui;
        System.Threading.Timer fallbackTimer;

        static readonly Color Bg = new Color(0.043f, 0.051f, 0.09f, 1f);       // #0b0d17
        static readonly Color Accent = new Color(0.843f, 0.949f, 0.02f, 1f);   // #d7f205

        protected override void OnCreate()
        {
            base.OnCreate();
            ui = SynchronizationContext.Current;
            dataDir = DirectoryInfo.Data;
            Log.Init(dataDir);
            Log.Write("Songless " + Version + " starting");
            lang = LoadLang();

            Window win = Window.Instance;
            win.BackgroundColor = Bg;
            Size2D ws = win.WindowSize;
            if (ws.Width > 0) W = ws.Width;
            if (ws.Height > 0) H = ws.Height;

            // заставка — первое, что видно, ещё до браузера и сети
            BuildSplash();
            win.Add(splash);
            ShowSplash();
            win.KeyEvent += OnKey;

            Site.CacheDir = Path.Combine(dataDir, "cache");
            Http.WebDir = Path.Combine(DirectoryInfo.Resource, "web");
            Http.Version = Version;
            Http.ShellInfo = Info;
            if (!Http.Start(FirstPort, 10))
            {
                Log.Write("server failed: " + Http.Error);
                ShowError(T("Не удалось запустить приложение: " + Http.Error + "\nНазад — выход",
                            "Could not start: " + Http.Error + "\nBack — exit"), false);
                return;
            }
            Log.Write("server on 127.0.0.1:" + Http.Port + " (log: http://<TV IP>:" + Http.Port + "/log)");
            nav = new Nav(Http.LocalBase);
            Task.Run(() => { Site.Prefetch(); Site.TrimImages(); });

            try
            {
                web = new WebView { Position = new Position(0, 0), Size = new Size(W, H), Focusable = true };
                foreach (var n in new[] { "JavaScriptEnabled", "AutomaticImageLoadingAllowed", "ScriptsOpenWindowsAllowed" })
                    SetTrue(web.Settings, n);
                var ua = Prop(web, "UserAgent") as string;
                if (!string.IsNullOrEmpty(ua)) { Site.UserAgent = ua; Log.Write("UA " + ua); }
                try { web.AddJavaScriptMessageHandler("tvshell", OnPageMessage); } catch (Exception e) { Log.Write("bridge: " + e.Message); }
                Hook(web, "PageLoadStarted", e => OnLoadStarted(Prop(e, "PageUrl") as string));
                Hook(web, "PageLoadFinished", e => OnLoadFinished(Prop(e, "PageUrl") as string));
                Hook(web, "PageLoadError", e => OnLoadError(Prop(e, "PageLoadError")));
                Hook(web, "UrlChanged", e => OnUrlChanged(Prop(e, "NewPageUrl") as string));
                FindEvalWithResult();

                win.Add(web);
                win.Remove(splash);   // заставка поверх браузера
                win.Add(splash);
                // браузеру нужен фокус для пульта, но без синей рамки NUI
                try { FocusManager.Instance.FocusIndicator = new View(); } catch (Exception e) { Log.Write("focus frame: " + e.Message); }
                FocusManager.Instance.SetCurrentFocusView(web);
                Load(nav.Start());
                StartTimer();
            }
            catch (Exception e)
            {
                Log.Write("webview: " + e);
                ShowError(T("Встроенный браузер не запустился:\n", "The built-in browser did not start:\n") + e.GetType().Name + ": " + e.Message, false);
            }
        }

        string T(string ru, string en) => lang == "en" ? en : ru;

        // ---------------------------------------------------------------- заставка и ошибка
        void BuildSplash()
        {
            splash = new View { Position = new Position(0, 0), Size = new Size(W, H), BackgroundColor = Bg };
            logo = new TextLabel(T("СОНГЛЕСС", "SONGLESS"))
            {
                TextColor = Accent, PixelSize = 64 * W / 1920f, Position = new Position(0, 0), Size = new Size(W, H),
                HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center
            };
            note = new TextLabel("")
            {
                TextColor = Color.White, PixelSize = 30 * W / 1920f, MultiLine = true,
                Position = new Position(W * 0.1f, H * 0.62f), Size = new Size(W * 0.8f, H * 0.3f),
                HorizontalAlignment = HorizontalAlignment.Center
            };
            splash.Add(logo);
            splash.Add(note);
        }

        void ShowSplash()
        {
            splashOn = true;
            splashUntil = DateTime.UtcNow.AddSeconds(15);
            if (!errorOn) note.Text = "";
            splash.Show();
        }

        void HideSplash()
        {
            if (!splashOn || errorOn) return;
            splashOn = false;
            splash.Hide();
        }

        void ShowError(string text, bool retry)
        {
            errorOn = true;
            splashOn = true;
            note.Text = text;
            splash.Show();
            Log.Write("error screen: " + text.Replace("\n", " / "));
        }

        // ---------------------------------------------------------------- переходы
        void Load(string url)
        {
            if (web == null || url == null) return;
            errorOn = false;
            loadingUrl = url;
            bundleAlive = false;
            finishedAt = DateTime.MinValue;
            loadAt = DateTime.UtcNow;
            fastUntil = DateTime.UtcNow.AddSeconds(20);
            ShowSplash();
            Log.Write("load " + url + "  [" + string.Join(" > ", nav.Stack.Select(ShortUrl)) + "]");
            try { web.LoadUrl(url); } catch (Exception e) { Log.Write("LoadUrl: " + e.Message); }
        }

        static string ShortUrl(string u) => u.StartsWith(Nav.Site) ? u.Substring(Nav.Site.Length) : u;

        void Reload() => Load(nav.Target(nav.Current));

        void DoBack()
        {
            var t = nav.Back();
            if (t == null) Quit(); else Load(t);
        }

        void Quit()
        {
            Log.Write("exit");
            try { fallbackTimer?.Dispose(); } catch { }
            Exit();
        }

        void OnLoadStarted(string url)
        {
            Log.Write("started " + url);
            if (RedirectOwn(url)) return;
            bundleAlive = false;
            finishedAt = DateTime.MinValue;
            fastUntil = DateTime.UtcNow.AddSeconds(20);
        }

        void OnLoadFinished(string url)
        {
            Log.Write("finished " + url + " in " + (int)(DateTime.UtcNow - loadAt).TotalMilliseconds + " ms");
            finishedAt = DateTime.UtcNow;
        }

        void OnUrlChanged(string url)
        {
            if (string.IsNullOrEmpty(url) || !url.StartsWith("http") || nav == null) return;
            if (RedirectOwn(url)) return;
            if (nav.Canonical(url) != nav.Current) { nav.Replace(url); Log.Write("url " + url); }
        }

        // Сайт сам ушёл на свою главную / каталог / артистов — показываем наши экраны.
        bool RedirectOwn(string url)
        {
            if (nav == null || string.IsNullOrEmpty(url) || nav.MenuOnSite || !Nav.IsSite(url) || !nav.IsOwn(url)) return false;
            var t = nav.Go(url, DateTime.UtcNow);
            if (t != null) { Log.Write("site page " + url + " -> app screen"); Load(t); }
            return true;
        }

        void OnLoadError(object err)
        {
            var code = Prop(err, "Code")?.ToString() ?? "";
            var url = Prop(err, "Url") as string ?? "";
            var desc = Prop(err, "Description") as string ?? "";
            Log.Write("load error " + code + " " + url + " " + desc);
            // отмена перехода (мы сами перехватили его) — не ошибка
            if (code.IndexOf("cancel", StringComparison.OrdinalIgnoreCase) >= 0) return;
            bool network = new[] { "connect", "lookup", "timeout", "tls", "certificate", "host", "network", "internet" }
                .Any(w => code.IndexOf(w, StringComparison.OrdinalIgnoreCase) >= 0 || desc.IndexOf(w, StringComparison.OrdinalIgnoreCase) >= 0);
            if (!network) return;
            if (url != "" && loadingUrl != null && nav.Canonical(url) != nav.Canonical(loadingUrl)) return;
            ShowError(T("Нет связи с songless.ru.\nOK — повторить, Назад — выход", "Cannot reach songless.ru.\nOK — retry, Back — exit"), true);
        }

        // ---------------------------------------------------------------- таймер: код на страницу, очередь сообщений
        void StartTimer()
        {
            try
            {
                var t = new Tizen.NUI.Timer(60);
                var ei = typeof(Tizen.NUI.Timer).GetEvent("Tick");
                var box = new TickBox(() => { OnTick(); return true; });
                var d = Delegate.CreateDelegate(ei.EventHandlerType, box, typeof(TickBox).GetMethod(nameof(TickBox.On)));
                ei.AddEventHandler(t, d);
                keep.Add(t); keep.Add(box); keep.Add(d);
                t.Start();
                return;
            }
            catch (Exception e) { Log.Write("NUI timer: " + e.Message + " — using a thread timer"); }
            if (ui == null) { Log.Write("no UI context: no timer"); return; }
            fallbackTimer = new System.Threading.Timer(_ => ui.Post(__ => { try { OnTick(); } catch (Exception e) { Log.Write("tick: " + e.Message); } }, null), null, 60, 60);
        }

        const string ProbeJs = "(function(){try{if(String(location.protocol).indexOf('http')!==0||!document.documentElement)return '-';" +
                               "if(!window.__tv)return '0';return window.__tvDrain?window.__tvDrain():'1';}catch(e){return 'e';}})()";
        const string NeedJs = "(function(){try{if(String(location.protocol).indexOf('http')===0&&document.documentElement&&!window.__tv&&!window.__tvAsked)" +
                              "{window.__tvAsked=1;window.tvshell.postMessage('{\"action\":\"need\"}');}}catch(e){}})()";

        void OnTick()
        {
            if (web == null) return;
            var now = DateTime.UtcNow;
            tick++;
            if (splashOn && !errorOn)
            {
                // страница не сказала «готово»: не держим заставку вечно
                if (now > splashUntil) { Log.Write("splash timeout"); HideSplash(); }
                else if (finishedAt != DateTime.MinValue && !bundleAlive && (now - finishedAt).TotalSeconds > 5) { Log.Write("no app code on page"); HideSplash(); }
            }
            bool fast = now < fastUntil;
            if (!fast && tick % 4 != 0) return;
            if (probing && (now - probeAt).TotalMilliseconds < 1500) return;
            if (evalWithResult == null) { try { web.EvaluateJavaScript(NeedJs); } catch { } return; }
            // ответ на запрос так и не пришёл несколько раз подряд — работаем только через сообщения моста
            if (probing && ++unanswered >= 5)
            {
                Log.Write("EvaluateJavaScript gives no results — using bridge messages only");
                evalWithResult = null; probing = false; return;
            }
            probing = true; probeAt = now;
            Eval(ProbeJs, r => { probing = false; unanswered = 0; OnProbe(r); });
        }

        void OnProbe(string r)
        {
            r = Unquote(r);
            if (r == "0") { Inject(); return; }
            if (r == "1") { bundleAlive = true; return; }
            if (r != null && r.StartsWith("["))
            {
                bundleAlive = true;
                try
                {
                    using (var doc = JsonDocument.Parse(r))
                        foreach (var m in doc.RootElement.EnumerateArray()) OnMessage(m);
                }
                catch (Exception e) { Log.Write("queue: " + e.Message); }
            }
        }

        void Inject()
        {
            var now = DateTime.UtcNow;
            if ((now - injectAt).TotalMilliseconds < 400) return;
            injectAt = now;
            try { web.EvaluateJavaScript(Http.Inject()); Log.Write("app code -> " + (Prop(web, "Url") as string ?? "?") + " (" + (int)(now - loadAt).TotalMilliseconds + " ms)"); }
            catch (Exception e) { Log.Write("inject: " + e.Message); }
        }

        string Info()
        {
            var o = new Dictionary<string, object>
            {
                ["local"] = Http.LocalBase, ["site"] = Site.Base, ["lang"] = lang, ["version"] = Version, ["app"] = AppId,
                ["menuOnSite"] = nav != null && nav.MenuOnSite, ["debug"] = false,
            };
            return JsonSerializer.Serialize(o);
        }

        // ---------------------------------------------------------------- сообщения страницы
        void OnPageMessage(string msg)
        {
            if (string.IsNullOrEmpty(msg)) return;
            try
            {
                using (var doc = JsonDocument.Parse(msg))
                    if (doc.RootElement.ValueKind == JsonValueKind.Object) { OnMessage(doc.RootElement); return; }
            }
            catch { }
            Log.Write("page: " + msg);
        }

        static string Str(JsonElement m, string k) =>
            m.ValueKind == JsonValueKind.Object && m.TryGetProperty(k, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;

        void OnMessage(JsonElement m)
        {
            var id = Str(m, "id");
            if (id != null)
            {
                if (seen.Contains(id)) return;
                seen.Add(id); seenOrder.Enqueue(id);
                if (seenOrder.Count > 500) seen.Remove(seenOrder.Dequeue());
            }
            var action = Str(m, "action") ?? "";
            if (action != "log") Log.Write("page -> " + action + " " + (Str(m, "url") ?? Str(m, "lang") ?? Str(m, "path") ?? ""));
            switch (action)
            {
                case "exit": Quit(); break;
                case "back": DoBack(); break;
                case "nav":
                    {
                        var u = Str(m, "url");
                        if (u == null) break;
                        var t = nav.Go(u, DateTime.UtcNow);
                        if (t != null) Load(t);
                        break;
                    }
                case "ready": bundleAlive = true; HideSplash(); break;
                case "need": Inject(); break;
                case "log": Log.Write("page: " + Str(m, "msg")); break;
                case "lang":
                    {
                        var l = Str(m, "lang");
                        if (l != "ru" && l != "en" || l == lang) break;
                        lang = l; SaveLang(l);
                        logo.Text = T("СОНГЛЕСС", "SONGLESS");
                        Reload();
                        break;
                    }
                case "proxyFail":
                    if (!nav.MenuOnSite)
                    {
                        Log.Write("the app could not get the menu data itself: showing the menu on songless.ru");
                        nav.MenuOnSite = true;
                        Reload();
                    }
                    break;
            }
        }

        // ---------------------------------------------------------------- пульт
        // Каждую кнопку получает и страница (сама), и оболочка. Оболочка пересылает её странице по имени —
        // код на странице повторит её, только если сам не получил.
        void OnKey(object sender, Window.KeyEventArgs e)
        {
            if (e.Key.State != Key.StateType.Down) return;
            var name = e.Key.KeyPressedName ?? "";
            bool back = name == "XF86Back" || name == "Escape";
            bool ok = name == "Return" || name == "KP_Enter" || name == "Select";
            if (name == "XF86Exit") { Quit(); return; }
            if (errorOn)
            {
                if (back) Quit();
                else if (ok && nav != null) Reload();
                return;
            }
            if (web == null) { if (back) Quit(); return; }
            // на странице ещё нет нашего кода (грузится, или сайт не ответил) — «Назад» делаем сами
            if (back && !bundleAlive) { Log.Write("back (page not ready)"); DoBack(); return; }
            try { web.EvaluateJavaScript("window.__shellKey&&window.__shellKey(" + JsonSerializer.Serialize(name) + ")"); }
            catch (Exception ex) { Log.Write("key bridge: " + ex.Message); }
        }

        protected override void OnPause()
        {
            Log.Write("paused");
            try { web?.EvaluateJavaScript("window.__shellVisible&&window.__shellVisible(false)"); } catch { }
            base.OnPause();
        }

        protected override void OnResume()
        {
            Log.Write("resumed");
            try { web?.EvaluateJavaScript("window.__shellVisible&&window.__shellVisible(true)"); } catch { }
            base.OnResume();
        }

        // ---------------------------------------------------------------- язык
        string PrefsPath => Path.Combine(dataDir, "prefs.json");

        string LoadLang()
        {
            try
            {
                if (File.Exists(PrefsPath))
                    using (var d = JsonDocument.Parse(File.ReadAllText(PrefsPath)))
                    {
                        var l = Str(d.RootElement, "lang");
                        if (l == "en" || l == "ru") return l;
                    }
            }
            catch (Exception e) { Log.Write("prefs: " + e.Message); }
            return "ru";   // по умолчанию русский: сайт и песни русские
        }

        void SaveLang(string l)
        {
            try { File.WriteAllText(PrefsPath, JsonSerializer.Serialize(new Dictionary<string, string> { ["lang"] = l })); }
            catch (Exception e) { Log.Write("prefs: " + e.Message); }
        }

        // ---------------------------------------------------------------- отражение: API WebView отличается между версиями Tizen
        static void SetTrue(object o, string name)
        {
            try
            {
                var p = o?.GetType().GetProperty(name);
                if (p != null && p.CanWrite) p.SetValue(o, true); else Log.Write("no setting " + name);
            }
            catch (Exception e) { Log.Write(name + ": " + e.Message); }
        }

        static object Prop(object o, string name)
        {
            try { return o?.GetType().GetProperty(name)?.GetValue(o); } catch { return null; }
        }

        void Hook(object target, string evt, Action<object> handler)
        {
            try
            {
                var ei = target.GetType().GetEvent(evt);
                if (ei == null) { Log.Write("no event " + evt); return; }
                var box = new EventBox(handler, evt);
                var d = Delegate.CreateDelegate(ei.EventHandlerType, box, typeof(EventBox).GetMethod(nameof(EventBox.On)));
                ei.AddEventHandler(target, d);
                keep.Add(box); keep.Add(d);
            }
            catch (Exception e) { Log.Write("event " + evt + ": " + e.Message); }
        }

        void FindEvalWithResult()
        {
            foreach (var m in typeof(WebView).GetMethods())
            {
                if (m.Name != "EvaluateJavaScript") continue;
                var ps = m.GetParameters();
                if (ps.Length == 2 && ps[0].ParameterType == typeof(string) && typeof(Delegate).IsAssignableFrom(ps[1].ParameterType))
                {
                    evalWithResult = m; evalCallbackType = ps[1].ParameterType;
                }
            }
            Log.Write(evalWithResult != null ? "EvaluateJavaScript with result: yes" : "EvaluateJavaScript with result: no (bridge messages only)");
        }

        void Eval(string js, Action<string> done)
        {
            try
            {
                var box = new ResultBox(null);
                box.Done = r => { lock (keep) keep.Remove(box); done(r); };
                var d = Delegate.CreateDelegate(evalCallbackType, box, typeof(ResultBox).GetMethod(nameof(ResultBox.On)));
                box.Self = d;
                lock (keep) keep.Add(box);
                evalWithResult.Invoke(web, new object[] { js, d });
            }
            catch (Exception e)
            {
                Log.Write("eval with result: " + e.GetBaseException().Message + " — switching to bridge messages");
                evalWithResult = null;
                probing = false;
            }
        }

        static string Unquote(string r)
        {
            if (r == null) return null;
            r = r.Trim();
            if (r.Length >= 2 && r[0] == '"' && r[r.Length - 1] == '"')
            {
                try { return JsonSerializer.Deserialize<string>(r); } catch { return r.Substring(1, r.Length - 2); }
            }
            return r;
        }

        class EventBox
        {
            readonly Action<object> a; readonly string name;
            public EventBox(Action<object> a, string name) { this.a = a; this.name = name; }
            public void On(object sender, object e) { try { a(e); } catch (Exception ex) { Log.Write(name + " handler: " + ex); } }
        }

        class TickBox
        {
            readonly Func<bool> f;
            public TickBox(Func<bool> f) { this.f = f; }
            public bool On(object source, object e) { try { return f(); } catch (Exception ex) { Log.Write("tick: " + ex); return true; } }
        }

        class ResultBox
        {
            public Action<string> Done; public Delegate Self;
            public ResultBox(Action<string> done) { Done = done; }
            public void On(string r) { try { Done?.Invoke(r); } catch (Exception ex) { Log.Write("eval result: " + ex); } }
        }

        static void Main(string[] args) => new App().Run(args);
    }
}
