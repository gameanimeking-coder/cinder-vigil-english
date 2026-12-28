// Cinder Vigil English launcher.
// Works from any folder. Steam launch option:  "<this folder>\CinderVigilEnglish.exe" %command%   (double-click the exe to set it)
// Before the game starts: adds the translated text to resources\app.asar and updates the archive hash stored in the exe.
// After it closes: puts the original bytes back, so Steam always updates untouched files.
// If anything looks unfamiliar after a game update, the game simply starts with its official English.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;

static class Program
{
    static readonly string Home = AppDomain.CurrentDomain.BaseDirectory;
    static readonly string Data = Writable(Home) ? Home : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "CinderVigilEnglish");
    static readonly string StateDir = Path.Combine(Data, "state");
    static readonly string StateFile = Path.Combine(StateDir, "state.txt");
    static readonly string HeaderFile = Path.Combine(StateDir, "header.bin");
    static readonly UTF8Encoding Utf8 = new UTF8Encoding(false);
    static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
    const string Lit = "\"(?:\\\\[\\s\\S]|[^\"\\\\])*\"|'(?:\\\\[\\s\\S]|[^'\\\\])*'|`(?:\\\\[\\s\\S]|[^`\\\\])*`";
    static readonly Regex Pair = new Regex("(" + Lit + "|[\\w$\\u4e00-\\u9fff]+)(\\s*:\\s*)(" + Lit + ")", RegexOptions.Compiled);
    static readonly Regex Escape = new Regex("\\\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|\\r?\\n|[\\s\\S])", RegexOptions.Compiled);
    static readonly Regex Slot = new Regex("\\{\\d+\\}", RegexOptions.Compiled);

    [STAThread]
    static int Main(string[] args)
    {
        if (args.Length == 0) { SetProcessDPIAware(); Application.EnableVisualStyles(); Application.Run(new SetupWindow()); return 0; }
        try
        {
            if (args[0] == "--patch") { string g = GameExe(args[1]); Restore(g); Patch(g); return 0; }
            if (args[0] == "--preview-setup") { using (var w = new SetupWindow()) using (var b = new Bitmap(w.Width, w.Height)) { w.StartPosition = FormStartPosition.Manual; w.Location = new Point(-9000, -9000); w.ShowInTaskbar = false; w.Show(); w.DrawToBitmap(b, new Rectangle(0, 0, w.Width, w.Height)); b.Save(args[1]); } return 0; }
            if (args[0] == "--set-option") { SteamSettings.Write(args[1], SteamSettings.With(SteamSettings.Read(args[1]))); return 0; }
            if (args[0] == "--unset-option") { SteamSettings.Write(args[1], SteamSettings.Without(SteamSettings.Read(args[1]))); return 0; }
            if (args[0] == "--preview-red") { using (var l = new RedLight(string.Join(" ", args.Skip(2)))) using (var b = new Bitmap(l.Width, l.Height)) { l.CreateControl(); l.DrawToBitmap(b, new Rectangle(0, 0, l.Width, l.Height)); b.Save(args[1]); } return 0; }
            if (args[0] == "--restore") { Restore(GameExe(args[1])); return 0; }
        }
        catch (Exception e) { Log("ERROR " + e); return 1; }
        return Play(args);
    }

    static int Play(string[] args)
    {
        string exe = Path.GetFullPath(args[0]), dir = Path.GetDirectoryName(exe);
        bool mine = !Running(exe), patched = false;
        string problem = null; // shown as a red light on top of the game
        if (mine)
        {
            try { Restore(exe); Patch(exe); patched = true; }
            catch (Exception e)
            {
                Log("Could not apply the translation, starting with official English. " + e);
                problem = e.Message;
                TryRestore(exe, 1);
            }
        }
        var psi = new ProcessStartInfo(exe, string.Join(" ", args.Skip(1).Select(Quote))) { UseShellExecute = false, WorkingDirectory = dir };
        var clock = Stopwatch.StartNew();
        int code;
        using (var p = Process.Start(psi)) { if (mine) Watch(p, exe, problem); p.WaitForExit(); code = p.ExitCode; }
        if (!mine) return 0;
        // The game may restart itself (graphics fallback), so wait until it has stayed closed for 2 seconds.
        for (int quiet = 0; quiet < 4; ) { Thread.Sleep(500); quiet = Running(exe) ? 0 : quiet + 1; }
        bool restored = TryRestore(exe, 30);
        if (patched && restored && code != 0 && clock.Elapsed.TotalSeconds < 15)
        {
            Log("The game stopped at startup (code " + code + ") with the translation on. Starting it with official English.");
            using (var p = Process.Start(psi)) { Watch(p, exe, "The game crashed at startup with the translation on."); p.WaitForExit(); }
        }
        return 0;
    }

    // ---------- red light ----------
    const string Mark = "\u200b\u200c\u200b"; // left in the window title by status-light.js once the translation has loaded

    // Shows the red light when nothing was applied, or when the game window is up for 60 seconds without the translation reporting in.
    static void Watch(Process p, string exe, string problem)
    {
        RedLight light = null;
        try
        {
            SetProcessDPIAware();
            var up = new Stopwatch(); var shown = new Stopwatch();
            int patience = Test("CINDER_PATIENCE", 60), life = Test("CINDER_LIFE", 120);
            while (!p.HasExited)
            {
                IntPtr w; string title; GameWindow(exe, out w, out title);
                if (w != IntPtr.Zero)
                {
                    if (!up.IsRunning) up.Start();
                    if (problem == null && title.Contains(Mark)) { if (light != null) Log("The translation reported in late. Red light removed."); return; }
                    if (light == null && (problem != null || up.Elapsed.TotalSeconds > patience))
                    {
                        string why = problem ?? "The game did not load the translation. Is the game language set to English?";
                        Log("Red light: " + why);
                        light = new RedLight(why); shown.Start();
                    }
                    if (light != null)
                    {
                        if (light.Closed2 || shown.Elapsed.TotalSeconds > life) return;
                        light.Follow(w, GetForegroundWindow() == w || Test("CINDER_LIFE", 0) > 0);
                    }
                }
                Application.DoEvents();
                Thread.Sleep(light == null ? 500 : 100);
            }
        }
        catch (Exception e) { Log("The red light could not be shown. " + e.Message); }
        finally { if (light != null) light.Dispose(); }
    }

    static int Test(string name, int normal) { int n; return int.TryParse(Environment.GetEnvironmentVariable(name), out n) ? n : normal; }

    static void GameWindow(string exe, out IntPtr window, out string title)
    {
        window = IntPtr.Zero; title = "";
        foreach (var p in Process.GetProcessesByName(Path.GetFileNameWithoutExtension(exe)))
            using (p)
                try { if (p.MainWindowHandle != IntPtr.Zero) { window = p.MainWindowHandle; title = p.MainWindowTitle ?? ""; return; } } catch { }
    }

    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr w, out Box r);
    [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr w, ref Point p);
    [StructLayout(LayoutKind.Sequential)] struct Box { public int L, T, R, B; }

    // A small label over the game's bottom right corner. Never takes the keyboard; a click removes it.
    class RedLight : Form
    {
        public bool Closed2;
        readonly string why; readonly float k;
        public RedLight(string text)
        {
            why = text.Length > 150 ? text.Substring(0, 150) + "..." : text;
            using (var g = Graphics.FromHwnd(IntPtr.Zero)) k = g.DpiX / 96f;
            FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; TopMost = true;
            BackColor = Color.FromArgb(13, 11, 16); ClientSize = new Size((int)(400 * k), (int)(100 * k)); DoubleBuffered = true;
            Click += (a, b) => { Closed2 = true; Hide(); };
        }
        protected override bool ShowWithoutActivation { get { return true; } }
        protected override CreateParams CreateParams { get { var c = base.CreateParams; c.ExStyle |= 0x08000000 | 0x80; return c; } }
        public void Follow(IntPtr game, bool visible)
        {
            Box r; var at = new Point(0, 0);
            if (GetClientRect(game, out r) && r.R > 0 && ClientToScreen(game, ref at)) Location = new Point(at.X + r.R - Width - (int)(16 * k), at.Y + r.B - Height - Math.Max((int)(84 * k), r.B * 95 / 1000)); else visible = false;
            if (Visible != visible) Visible = visible;
        }
        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics; var red = Color.FromArgb(255, 75, 62); g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
            using (var pen = new Pen(red, k)) g.DrawRectangle(pen, 0, 0, Width - 1, Height - 1);
            using (var b = new SolidBrush(red)) g.FillEllipse(b, 14 * k, 14 * k, 12 * k, 12 * k);
            using (var big = new Font("Segoe UI", 15 * k, FontStyle.Bold, GraphicsUnit.Pixel)) using (var b = new SolidBrush(Color.FromArgb(239, 230, 210))) g.DrawString("English mod: NOT WORKING", big, b, 33 * k, 9 * k);
            using (var small = new Font("Segoe UI", 12.5f * k, GraphicsUnit.Pixel)) using (var b = new SolidBrush(Color.FromArgb(207, 196, 172)))
                g.DrawString(why + " The game is in official English.", small, b, new RectangleF(13 * k, 34 * k, Width - 24 * k, Height - 38 * k));
        }
    }

    static bool TryRestore(string exe, int tries)
    {
        for (int i = 1; ; i++)
        {
            try { Restore(exe); return true; }
            catch (Exception e)
            {
                if (i >= tries) { Log("Restore postponed to the next launch. " + e.Message); return false; }
                Thread.Sleep(500);
            }
        }
    }

    // ---------- patch ----------
    static void Patch(string exe)
    {
        string asar = Asar(exe);
        byte[] prefix, header;
        ReadHeader(asar, out prefix, out header);
        string oldHash = Sha(header);
        byte[] image = File.ReadAllBytes(exe);
        long hashPos = FindOnce(image, oldHash);
        bool hashOff = hashPos < 0 && HashSwitchedOff(image);
        if (hashPos < 0 && !hashOff) throw new Exception("Hash check failed: the exe does not hold the archive's hash " + oldHash + ". An update may be unfinished.");

        var words = Json.Deserialize<Dictionary<string, string>>(File.ReadAllText(Path.Combine(Home, "overrides.json"), Utf8));
        string head = Utf8.GetString(header), notes = "";
        long baseOff = 8 + BitConverter.ToUInt32(prefix, 4), end = new FileInfo(asar).Length, at = end;
        var added = new List<byte[]>();
        int applied = 0, kept = 0;
        var fresh = new Dictionary<string, string>();

        using (var f = new FileStream(asar, FileMode.Open, FileAccess.Read, FileShare.Read))
        {
            // The English text table: normally en-*.js. If an update renames it, look through all scripts for it.
            // An update can leave an old build's copy next to the one in use (1.1.3 did), so every copy gets the translation.
            var tables = new List<KeyValuePair<Entry, string>>();
            foreach (Entry e in Find(head, "en-[^\"]+\\.m?js"))
            {
                string t = Utf8.GetString(ReadEntry(f, baseOff, e));
                if (Likeness(t, words) >= 500) tables.Add(new KeyValuePair<Entry, string>(e, t));
            }
            if (tables.Count == 0)
            {
                var found = new List<KeyValuePair<int, KeyValuePair<Entry, string>>>();
                foreach (Entry e in Find(head, "[^\"]+\\.m?js"))
                {
                    if (e.Size < 200000 || e.Size > 5000000 || e.Name.StartsWith("main")) continue;
                    string t = Utf8.GetString(ReadEntry(f, baseOff, e));
                    int n = Likeness(t, words);
                    if (n > 500) found.Add(new KeyValuePair<int, KeyValuePair<Entry, string>>(n, new KeyValuePair<Entry, string>(e, t)));
                }
                // Copies of the English table score about the same; anything far below the best is another language.
                if (found.Count > 0) { int best = found.Max(x => x.Key); tables = found.Where(x => x.Key >= best * 0.8).Select(x => x.Value).ToList(); }
                if (tables.Count > 0) notes += ", text file found as " + string.Join(" + ", tables.Select(x => x.Key.Name));
            }
            if (tables.Count == 0) throw new Exception("The English text file was not found; the game's file layout has changed.");

            var names = Optional<Dictionary<string, string[]>>("names.json") ?? new Dictionary<string, string[]>();
            bool loading = false;
            // The loading screen is a separate extra: if it cannot be done, everything else still goes in.
            try
            {
                foreach (Entry e in Find(head, "index\\.html"))
                {
                    if (e.Size > 4000000) continue;
                    string html = Utf8.GetString(ReadEntry(f, baseOff, e));
                    int a = html.IndexOf("\"en\":{", StringComparison.Ordinal); if (a < 0) continue;
                    int b = html.IndexOf('}', a); if (b < 0) continue;
                    string part = Pair.Replace(html.Substring(a + 5, b - a - 4), x =>
                    {
                        string t;
                        return words.TryGetValue(Text(x.Groups[1].Value), out t) && SameSlots(Text(x.Groups[3].Value), t) && t.IndexOf('<') < 0
                            ? x.Groups[1].Value + x.Groups[2].Value + JsString(t) : x.Value;
                    });
                    loading = true;
                    html = html.Substring(0, a + 5) + part + html.Substring(b + 1);
                    head = Swap(head, e.Raw, NewEntry(e, Utf8.GetBytes(html), at - baseOff, added, ref at));
                    break;
                }
            }
            catch (Exception e) { loading = false; notes += ", loading screen skipped (" + e.Message + ")"; }

            string fix = Path.Combine(Home, "layout-fix.js"), lamp = Path.Combine(Home, "status-light.js");
            string guide = Path.Combine(Home, "crafting-guide.js"); // optional: players may delete it
            string extras = "";
            if (File.Exists(fix)) { extras += "\n" + File.ReadAllText(fix, Utf8); notes += ", layout fix on"; } else notes += ", layout fix MISSING";
            if (File.Exists(guide)) { extras += "\n" + File.ReadAllText(guide, Utf8); notes += ", crafting guide on"; }
            if (tables.Count > 1) notes += ", " + tables.Count + " copies of the text file";

            foreach (var table in tables)
            {
                int hits = 0, left = 0; // counted per copy, so the status light speaks for the copy the game loads
                var missing = new HashSet<string>();
                string done = Pair.Replace(table.Value, x =>
                {
                    string k = Text(x.Groups[1].Value), v = Text(x.Groups[3].Value), t;
                    if (words.TryGetValue(k, out t))
                    {
                        if (SameSlots(v, t)) hits++; else { left++; t = v; }
                    }
                    else { t = Tidy(k, v, names); fresh[k] = t; missing.Add(k); }
                    return x.Groups[1].Value + x.Groups[2].Value + JsString(t);
                }) + extras;
                applied = Math.Max(applied, hits); kept = Math.Max(kept, left);
                if (File.Exists(lamp))
                {
                    var expect = new List<string>(); string w;
                    foreach (string k in new[] { "设置", "退出", "更新说明", "模组" }) if (words.TryGetValue(k, out w)) expect.Add(w);
                    done += "\n;globalThis.__englishFix=" + Json.Serialize(new { applied = hits, official = missing.Count + left, loading, names = names.Count > 0, expect }) + ";\n" + File.ReadAllText(lamp, Utf8);
                }
                head = Swap(head, table.Key.Raw, NewEntry(table.Key, Utf8.GetBytes(done), at - baseOff, added, ref at));
            }
        }

        // The header must keep its exact length. If it grew by a few digits, take the room from a licence note or readme the game never reads.
        byte[] next = Utf8.GetBytes(head);
        for (int tries = 0; next.Length > header.Length && tries < 20; tries++)
        {
            Entry spare = Find(head, "FusionPixel-SOURCE\\.txt|README\\.md|LICENSE(?:\\.\\w+)?|[^\"]+\\.(?:md|map|d\\.ts)").Where(e => e.Size > 0).OrderByDescending(e => e.Raw.Length).FirstOrDefault();
            if (spare == null) throw new Exception("No room in the archive header.");
            head = Swap(head, spare.Raw, "\"" + spare.Name + "\":{\"size\":0,\"offset\":\"0\"}");
            next = Utf8.GetBytes(head);
        }
        if (next.Length > header.Length) throw new Exception("No room in the archive header.");
        next = next.Concat(Enumerable.Repeat((byte)' ', header.Length - next.Length)).ToArray();
        string newHash = Sha(next);

        // Save everything needed to undo this before touching the game.
        Directory.CreateDirectory(StateDir);
        File.WriteAllBytes(HeaderFile, prefix.Concat(header).ToArray());
        File.WriteAllLines(StateFile, new[] { asar, end.ToString(), oldHash, newHash, File.GetLastWriteTimeUtc(asar).Ticks.ToString(), File.GetLastWriteTimeUtc(exe).Ticks.ToString() }, Utf8);

        using (var f = new FileStream(asar, FileMode.Open, FileAccess.ReadWrite, FileShare.None))
        using (var x = new FileStream(exe, FileMode.Open, FileAccess.ReadWrite, FileShare.None))
        {
            f.Position = end;
            foreach (var d in added) f.Write(d, 0, d.Length);
            f.Position = 16; f.Write(next, 0, next.Length);
            byte[] h = Encoding.ASCII.GetBytes(newHash);
            if (!hashOff) { x.Position = hashPos; x.Write(h, 0, h.Length); }
            f.Flush(true); x.Flush(true);
        }
        if (!hashOff) CheckHash(asar, exe, "after patching");

        string news = Path.Combine(Data, "new-strings.json");
        if (fresh.Count > 0) File.WriteAllText(news, "{\r\n" + string.Join(",\r\n", fresh.Select(p => JsString(p.Key) + ": " + JsString(p.Value))) + "\r\n}", Utf8);
        else if (File.Exists(news)) File.Delete(news);
Log("Translation applied: " + applied + " strings, " + fresh.Count + " new in official English, " + kept + " kept official" + notes + ". "
            + (hashOff ? "This version does not check an archive hash" : "Archive hash OK") + " (" + oldHash.Substring(0, 8) + " -> " + newHash.Substring(0, 8) + ").");
    }

    // ---------- restore ----------
    static void Restore(string exe)
    {
        if (!File.Exists(StateFile) || !File.Exists(HeaderFile)) return;
        string[] s = File.ReadAllLines(StateFile, Utf8);
        string asar = Asar(exe);
        if (!string.Equals(s[0], asar, StringComparison.OrdinalIgnoreCase)) throw new Exception("Saved state belongs to another folder: " + s[0]);
        long end = long.Parse(s[1]);
        byte[] saved = File.ReadAllBytes(HeaderFile);
        byte[] image = File.ReadAllBytes(exe);
        long pos = FindOnce(image, s[3]);
        if (pos < 0) pos = FindOnce(image, s[2]);

        bool ours = new FileInfo(asar).Length >= end;
        if (ours)
            using (var f = File.OpenRead(asar)) ours = ReadExact(f, 16).SequenceEqual(saved.Take(16));
        if (ours && pos < 0)
        {
            byte[] p0, h0; ReadHeader(asar, out p0, out h0);
            string now = Sha(h0); ours = now == s[3] || now == s[2];
        }
        if (!ours)
        {
            // Steam replaced the files since the last run, so there is nothing of ours to undo.
            Log("The game was updated since the last run. Old undo data dropped.");
            ClearState(); return;
        }
        if (saved.Length < 17 || Sha(saved.Skip(16).ToArray()) != s[2]) throw new Exception("Saved header is damaged. Use Steam's Verify integrity of game files.");
        using (var f = new FileStream(asar, FileMode.Open, FileAccess.ReadWrite, FileShare.None))
        using (var x = new FileStream(exe, FileMode.Open, FileAccess.ReadWrite, FileShare.None))
        {
            f.Write(saved, 0, saved.Length); f.SetLength(end);
            byte[] h = Encoding.ASCII.GetBytes(s[2]);
            if (pos >= 0) { x.Position = pos; x.Write(h, 0, h.Length); }
            f.Flush(true); x.Flush(true);
        }
        File.SetLastWriteTimeUtc(asar, new DateTime(long.Parse(s[4]), DateTimeKind.Utc));
        File.SetLastWriteTimeUtc(exe, new DateTime(long.Parse(s[5]), DateTimeKind.Utc));
        if (pos >= 0) CheckHash(asar, exe, "after restoring");
        ClearState();
        Log("Original files restored. Archive hash OK (" + s[2].Substring(0, 8) + ").");
    }

    static void ClearState() { File.Delete(StateFile); File.Delete(HeaderFile); }

    static void CheckHash(string asar, string exe, string when)
    {
        byte[] p, h; ReadHeader(asar, out p, out h);
        if (FindOnce(exe, Sha(h)) < 0) throw new Exception("Hash check failed " + when + ".");
    }

    // ---------- helpers ----------
    static string Asar(string exe) { return Path.Combine(Path.GetDirectoryName(Path.GetFullPath(exe)), "resources", "app.asar"); }

    // The game's own exe is by far the largest one in its folder, whatever it is called.
    static string GameExe(string path)
    {
        return Directory.Exists(path) ? new DirectoryInfo(path).GetFiles("*.exe").OrderByDescending(f => f.Length).First().FullName : Path.GetFullPath(path);
    }

    // Electron's own switch in the exe that says whether the archive hash is checked at startup.
    static bool HashSwitchedOff(byte[] image)
    {
        byte[] mark = Encoding.ASCII.GetBytes("dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX");
        for (int i = Array.IndexOf(image, mark[0]); i >= 0 && i < image.Length - 48; i = Array.IndexOf(image, mark[0], i + 1))
        {
            int j = 1; while (j < mark.Length && image[i + j] == mark[j]) j++;
            if (j == mark.Length) return image[i + 33] > 4 && image[i + 34 + 4] == (byte)'0';
        }
        return false;
    }

    class Entry { public string Raw, Name; public long Offset; public int Size; }

    // Finds files in the archive list by name pattern, whatever order their details are written in.
    static List<Entry> Find(string head, string name)
    {
        var list = new List<Entry>();
        foreach (Match m in new Regex("\"(" + name + ")\":\\{((?:[^{}\"]|\"[^\"]*\"|\\{[^{}]*\\})*)\\}").Matches(head))
        {
            string body = m.Groups[2].Value;
            Match size = Regex.Match(body, "\"size\":(\\d+)"), off = Regex.Match(body, "\"offset\":\"(\\d+)\"");
            if (!size.Success || !off.Success || size.Groups[1].Value.Length > 9 || body.Contains("\"unpacked\":true")) continue;
            list.Add(new Entry { Raw = m.Value, Name = m.Groups[1].Value, Size = int.Parse(size.Groups[1].Value), Offset = long.Parse(off.Groups[1].Value) });
        }
        return list;
    }

    static string Swap(string all, string from, string to)
    {
        int i = all.IndexOf(from, StringComparison.Ordinal);
        return all.Substring(0, i) + to + all.Substring(i + from.Length);
    }

    static string NewEntry(Entry m, byte[] data, long offset, List<byte[]> added, ref long at)
    {
        const int block = 4194304;
        var blocks = new List<string>();
        for (int i = 0; i < data.Length; i += block) blocks.Add("\"" + Sha(data.Skip(i).Take(block).ToArray()) + "\"");
        added.Add(data); at += data.Length;
        return "\"" + m.Name + "\":{\"size\":" + data.Length + ",\"offset\":\"" + offset + "\",\"integrity\":{\"algorithm\":\"SHA256\",\"hash\":\"" + Sha(data)
            + "\",\"blockSize\":" + block + ",\"blocks\":[" + string.Join(",", blocks) + "]}}";
    }

    static byte[] ReadEntry(FileStream f, long baseOff, Entry m) { f.Position = baseOff + m.Offset; return ReadExact(f, m.Size); }

    static void ReadHeader(string asar, out byte[] prefix, out byte[] header)
    {
        using (var f = File.OpenRead(asar))
        {
            prefix = ReadExact(f, 16);
            uint n = BitConverter.ToUInt32(prefix, 12);
            if (BitConverter.ToUInt32(prefix, 0) != 4 || n > 200000000) throw new Exception("app.asar has an unknown format.");
            header = ReadExact(f, (int)n);
        }
    }

    static byte[] ReadExact(Stream f, int n)
    {
        var b = new byte[n]; int got = 0;
        while (got < n) { int r = f.Read(b, got, n - got); if (r <= 0) throw new EndOfStreamException(); got += r; }
        return b;
    }

    // Position of a 64-character hash that must occur exactly once in the exe; -1 otherwise.
    static long FindOnce(string file, string hash) { return FindOnce(File.ReadAllBytes(file), hash); }
    static long FindOnce(byte[] d, string hash)
    {
        byte[] w = Encoding.ASCII.GetBytes(hash);
        long found = -1;
        // Any occurrence covers exactly one position that is a multiple of 64, so only those need a look.
        for (int i = 0; i < d.Length; i += 64)
        {
            byte c = d[i];
            if (!(c >= '0' && c <= '9' || c >= 'a' && c <= 'f')) continue;
            for (int s = Math.Max(0, i - 63); s <= i && s + 64 <= d.Length; s++)
            {
                int j = 0; while (j < 64 && d[s + j] == w[j]) j++;
                if (j < 64) continue;
                if (found >= 0) return -1;
                found = s;
            }
        }
        return found;
    }

    static string Sha(byte[] d)
    {
        using (var h = SHA256.Create()) return BitConverter.ToString(h.ComputeHash(d)).Replace("-", "").ToLowerInvariant();
    }

    // Decodes a JavaScript string literal ("...", '...' or `...`) or a bare key.
    static string Text(string raw)
    {
        if (raw[0] != '"' && raw[0] != '\'' && raw[0] != '`') return raw;
        string t = raw.Substring(1, raw.Length - 2);
        if (t.IndexOf('\\') < 0) return t;
        return Escape.Replace(t, m =>
        {
            string e = m.Groups[1].Value;
            if (e.Length > 2) return ((char)Convert.ToInt32(e.Substring(1), 16)).ToString();
            switch (e)
            {
                case "n": return "\n"; case "r": return "\r"; case "t": return "\t"; case "b": return "\b"; case "f": return "\f"; case "v": return "\v"; case "0": return "\0";
                case "\n": case "\r\n": return "";
                default: return e;
            }
        });
    }

    static string JsString(string s)
    {
        var b = new StringBuilder("\"");
        foreach (char c in s)
            if (c == '"' || c == '\\') b.Append('\\').Append(c);
            else if (c == '\n') b.Append("\\n");
            else if (c < 32 || c == '\u2028' || c == '\u2029') b.Append("\\u" + ((int)c).ToString("x4"));
            else b.Append(c);
        return b.Append('"').ToString();
    }

    // How many lines read exactly like our English: tells the English table from the other languages.
    static int Likeness(string js, Dictionary<string, string> words)
    {
        int n = 0; string t;
        foreach (Match x in Pair.Matches(js)) if (words.TryGetValue(Text(x.Groups[1].Value), out t) && t == Text(x.Groups[3].Value)) n++;
        return n;
    }

    // New official lines: straight quotes (the pixel font draws curly ones twice as wide) and our versions of known names.
    static string Tidy(string key, string text, Dictionary<string, string[]> names)
    {
        string t = text.Replace('\u2019', '\'').Replace('\u2018', '\'').Replace('\u201c', '"').Replace('\u201d', '"');
        foreach (var n in names.Where(n => key.Contains(n.Key)).OrderByDescending(n => n.Key.Length)) t = t.Replace(n.Value[0], n.Value[1]);
        return SameSlots(text, t) ? t : text;
    }

    static T Optional<T>(string file) where T : class
    {
        try { return Json.Deserialize<T>(File.ReadAllText(Path.Combine(Home, file), Utf8)); } catch { return null; }
    }

    static bool SameSlots(string a, string b)
    {
        Func<string, string> f = s => string.Join("", Slot.Matches(s).Cast<Match>().Select(m => m.Value).OrderBy(v => v, StringComparer.Ordinal));
        return f(a) == f(b);
    }

    static string Quote(string a)
    {
        if (a.Length > 0 && a.IndexOfAny(new[] { ' ', '\t', '"' }) < 0) return a;
        return "\"" + Regex.Replace(Regex.Replace(a, "(\\\\*)\"", "$1$1\\\""), "(\\\\+)$", "$1$1") + "\"";
    }

    // Undo data and the log go next to the launcher, or to the user's own folder if this one is read-only.
    static bool Writable(string dir)
    {
        try { string f = Path.Combine(dir, "write-test.tmp"); File.WriteAllText(f, ""); File.Delete(f); return true; } catch { return false; }
    }

    static bool Running(string exe)
    {
        foreach (var p in Process.GetProcessesByName(Path.GetFileNameWithoutExtension(exe)))
            using (p)
            {
                try { if (string.Equals(p.MainModule.FileName, exe, StringComparison.OrdinalIgnoreCase)) return true; }
                catch { return true; }
            }
        return false;
    }

    static void Log(string s)
    {
        try
        {
            Directory.CreateDirectory(Data);
            string f = Path.Combine(Data, "log.txt");
            if (File.Exists(f) && new FileInfo(f).Length > 200000) File.Delete(f);
            File.AppendAllText(f, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss  ") + s + "\r\n", Utf8);
        }
        catch { }
    }
}
