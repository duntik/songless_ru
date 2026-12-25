// Журнал приложения: последние строки в памяти (их отдаёт /log) и файл в каталоге данных.
using System;
using System.Collections.Generic;
using System.IO;

namespace Songless
{
    public static class Log
    {
        static readonly object Gate = new object();
        static readonly List<string> Lines = new List<string>();
        static string path;
        public static bool Echo;   // тесты на компьютере: ещё и в stderr

        public static void Init(string dataDir)
        {
            try { path = Path.Combine(dataDir, "songless-log.txt"); File.WriteAllText(path, ""); } catch { path = null; }
        }

        public static void Write(string s)
        {
            string line = DateTime.Now.ToString("HH:mm:ss.fff") + " " + s;
            lock (Gate)
            {
                Lines.Add(line);
                if (Lines.Count > 400) Lines.RemoveAt(0);
                try { if (path != null) File.AppendAllText(path, line + "\n"); } catch { }
            }
            if (Echo) Console.Error.WriteLine(line);
        }

        public static string Text()
        {
            lock (Gate) return string.Join("\n", Lines) + "\n";
        }
    }
}
