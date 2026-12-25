// Stand-ins for the few Tizen.NUI types App.cs uses, shaped like TizenFX API 10 as far as we know it.
// Only for compiling and smoke-testing App.cs on a computer; the real build uses Tizen.NET.
using System;
using System.Collections.Generic;

namespace Tizen.NUI
{
    public delegate R EventHandlerWithReturnType<T, U, R>(T source, U e);

    public class NUIApplication
    {
        public class Dirs { public string Data = System.IO.Path.GetTempPath(); public string Resource = System.IO.Path.GetTempPath(); }
        public Dirs DirectoryInfo { get; } = new Dirs();
        protected virtual void OnCreate() { }
        protected virtual void OnPause() { }
        protected virtual void OnResume() { }
        public void Exit() { Exited = true; }
        public bool Exited;
        public void Run(string[] args) { OnCreate(); }
    }

    public class Color
    {
        public Color(float r, float g, float b, float a) { }
        public static readonly Color White = new Color(1, 1, 1, 1);
    }
    public class Position { public Position(float x, float y) { } }
    public class Size { public Size(float w, float h) { } }
    public class Size2D { public int Width = 1920, Height = 1080; }
    public enum HorizontalAlignment { Begin, Center, End }
    public enum VerticalAlignment { Top, Center, Bottom }

    public class Key
    {
        public enum StateType { Unknown, Down, Up }
        public StateType State { get; set; }
        public string KeyPressedName { get; set; }
    }

    public class Window
    {
        public static Window Instance { get; } = new Window();
        public Color BackgroundColor { get; set; }
        public Size2D WindowSize { get; } = new Size2D();
        public class KeyEventArgs : EventArgs { public Key Key { get; set; } }
        public event EventHandler<KeyEventArgs> KeyEvent;
        public readonly List<BaseComponents.View> Children = new List<BaseComponents.View>();
        public void Add(BaseComponents.View v) { Children.Add(v); }
        public void Remove(BaseComponents.View v) { Children.Remove(v); }
        public void Press(string name) { KeyEvent?.Invoke(this, new KeyEventArgs { Key = new Key { State = Key.StateType.Down, KeyPressedName = name } }); }
    }

    public class FocusManager
    {
        public static FocusManager Instance { get; } = new FocusManager();
        public BaseComponents.View FocusIndicator { get; set; }
        public bool SetCurrentFocusView(BaseComponents.View v) => true;
    }

    public class Timer
    {
        public Timer(uint ms) { }
        public class TickEventArgs : EventArgs { }
        public event EventHandlerWithReturnType<object, TickEventArgs, bool> Tick;
        public void Start() { }
        public bool Fire() => Tick == null || Tick(this, new TickEventArgs());
    }

    public class WebSettings
    {
        public bool JavaScriptEnabled { get; set; }
        public bool AutomaticImageLoadingAllowed { get; set; }
        public bool ScriptsOpenWindowsAllowed { get; set; }
    }

    public class WebPageLoadError
    {
        public enum ErrorCode { Unknown, Canceled, CantConnect, CantLookupHost, RequestTimeout }
        public string Url { get; set; }
        public ErrorCode Code { get; set; }
        public string Description { get; set; }
    }
    public class WebViewPageLoadEventArgs : EventArgs { public string PageUrl { get; set; } }
    public class WebViewPageLoadErrorEventArgs : EventArgs { public WebPageLoadError PageLoadError { get; set; } }
    public class WebViewUrlChangedEventArgs : EventArgs { public string NewPageUrl { get; set; } }
}

namespace Tizen.NUI.BaseComponents
{
    public class View
    {
        public Position Position { get; set; }
        public Size Size { get; set; }
        public Color BackgroundColor { get; set; }
        public bool Focusable { get; set; }
        public bool Visible = true;
        public readonly List<View> Children = new List<View>();
        public void Add(View v) { Children.Add(v); }
        public void Show() { Visible = true; }
        public void Hide() { Visible = false; }
    }

    public class TextLabel : View
    {
        public TextLabel(string text) { Text = text; }
        public string Text { get; set; }
        public Color TextColor { get; set; }
        public float PixelSize { get; set; }
        public bool MultiLine { get; set; }
        public HorizontalAlignment HorizontalAlignment { get; set; }
        public VerticalAlignment VerticalAlignment { get; set; }
    }

    public class WebView : View
    {
        public delegate void JavaScriptMessageHandler(string message);
        public WebSettings Settings { get; } = new WebSettings();
        public string UserAgent { get; set; } = "StubAgent/1.0";
        public string Url { get; set; }
        public event EventHandler<WebViewPageLoadEventArgs> PageLoadStarted;
        public event EventHandler<WebViewPageLoadEventArgs> PageLoadFinished;
        public event EventHandler<WebViewPageLoadErrorEventArgs> PageLoadError;
        public event EventHandler<WebViewUrlChangedEventArgs> UrlChanged;

        public readonly Dictionary<string, JavaScriptMessageHandler> Handlers = new Dictionary<string, JavaScriptMessageHandler>();
        public readonly List<string> Loaded = new List<string>();
        public readonly List<string> Evaluated = new List<string>();
        public Func<string, string> Answer = js => "1";   // what the page "returns" for a script

        public void AddJavaScriptMessageHandler(string name, JavaScriptMessageHandler h) { Handlers[name] = h; }
        public void LoadUrl(string url)
        {
            Loaded.Add(url); Url = url;
            PageLoadStarted?.Invoke(this, new WebViewPageLoadEventArgs { PageUrl = url });
            UrlChanged?.Invoke(this, new WebViewUrlChangedEventArgs { NewPageUrl = url });
        }
        public void FinishLoad() => PageLoadFinished?.Invoke(this, new WebViewPageLoadEventArgs { PageUrl = Url });
        public void FailLoad(WebPageLoadError.ErrorCode code) =>
            PageLoadError?.Invoke(this, new WebViewPageLoadErrorEventArgs { PageLoadError = new WebPageLoadError { Url = Url, Code = code, Description = code.ToString() } });
        public void ChangeUrl(string url) { Url = url; UrlChanged?.Invoke(this, new WebViewUrlChangedEventArgs { NewPageUrl = url }); }
        public void EvaluateJavaScript(string js) { Evaluated.Add(js); }
        public void EvaluateJavaScript(string js, JavaScriptMessageHandler h) { Evaluated.Add(js); h(Answer(js)); }
        public void Post(string msg) => Handlers["tvshell"](msg);
    }
}
