// The window shown when the launcher is opened by double-click. It tells Steam to start the game through this launcher,
// wherever this folder is. Only one thing is changed: the game's own launch option in Steam.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

static class SteamSettings
{
    public const string AppId = "5659500";
    static readonly string[] AppsPath = { "UserLocalConfigStore", "Software", "Valve", "Steam", "apps" };
    static readonly UTF8Encoding Utf8 = new UTF8Encoding(false);
    public static readonly string Me = Application.ExecutablePath;

    public static string Folder()
    {
        string p = Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam", "SteamPath", null) as string
            ?? Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node\Valve\Steam", "InstallPath", null) as string;
        return p == null ? null : Path.GetFullPath(p.Replace('/', '\\'));
    }

    // Looks through every Steam library for the game.
    public static string Game(string steam)
    {
        var libs = new List<string> { steam };
        string list = Path.Combine(steam, "steamapps", "libraryfolders.vdf");
        if (File.Exists(list)) foreach (Match m in Regex.Matches(File.ReadAllText(list, Utf8), "\"path\"\\s+\"((?:\\\\.|[^\"\\\\])*)\"")) libs.Add(Plain(m.Groups[1].Value));
        foreach (string lib in libs)
        {
            string note = Path.Combine(lib, "steamapps", "appmanifest_" + AppId + ".acf");
            if (!File.Exists(note)) continue;
            Match dir = Regex.Match(File.ReadAllText(note, Utf8), "\"installdir\"\\s+\"((?:\\\\.|[^\"\\\\])*)\"");
            string game = dir.Success ? Path.Combine(lib, "steamapps", "common", Plain(dir.Groups[1].Value)) : "";
            if (File.Exists(Path.Combine(game, "resources", "app.asar"))) return game;
        }
        return null;
    }

    // The settings file of the Steam account used last.
    public static string UserFile(string steam)
    {
        string users = Path.Combine(steam, "config", "loginusers.vdf"), data = Path.Combine(steam, "userdata");
        if (File.Exists(users))
            foreach (Match m in Regex.Matches(File.ReadAllText(users, Utf8), "\"(7656\\d{13})\"\\s*\\{([^}]*)\\}"))
                if (Regex.IsMatch(m.Groups[2].Value, "\"MostRecent\"\\s+\"1\"", RegexOptions.IgnoreCase))
                {
                    string f = Path.Combine(data, (long.Parse(m.Groups[1].Value) - 76561197960265728L).ToString(), "config", "localconfig.vdf");
                    if (File.Exists(f)) return f;
                }
        return !Directory.Exists(data) ? null : Directory.GetDirectories(data).Select(d => Path.Combine(d, "config", "localconfig.vdf"))
            .Where(File.Exists).OrderByDescending(File.GetLastWriteTimeUtc).FirstOrDefault();
    }

    public static string With(string old)
    {
        string rest = Without(old), me = "\"" + Me + "\" ";
        return rest == "" ? me + "%command%" : rest.Contains("%command%") ? me + rest : me + "%command% " + rest;
    }
    public static string Without(string old)
    {
        string s = Regex.Replace(old ?? "", "\"?[^\"]*CinderVigilEnglish\\.exe\"?\\s*", "", RegexOptions.IgnoreCase).Trim();
        return s == "%command%" ? "" : s;
    }

    public static string Read(string file) { int a, b; string t = File.ReadAllText(file, Utf8); return Locate(t, out a, out b) == 2 ? Plain(t.Substring(a, b - a)) : ""; }

    public static void Write(string file, string value)
    {
        string t = File.ReadAllText(file, Utf8), nl = t.Contains("\r\n") ? "\r\n" : "\n", quoted = value.Replace("\\", "\\\\").Replace("\"", "\\\"");
        int a, b, kind = Locate(t, out a, out b);
        string line = nl + "\t\t\t\t\t\t\"LaunchOptions\"\t\t\"" + quoted + "\"";
        if (kind == 0) throw new Exception("Steam's settings file has an unknown layout.");
        string next = kind == 2 ? t.Substring(0, a) + quoted + t.Substring(b)
            : kind == 1 ? t.Insert(a, line)
            : t.Insert(a, nl + "\t\t\t\t\t\"" + AppId + "\"" + nl + "\t\t\t\t\t{" + line + nl + "\t\t\t\t\t}");
        int c, d;
        if (Locate(next, out c, out d) != 2 || Plain(next.Substring(c, d - c)) != value) throw new Exception("The new setting could not be confirmed, so nothing was changed.");
        File.Copy(file, file + ".before-english-mod", true);
        File.WriteAllText(file + ".tmp", next, Utf8);
        File.Replace(file + ".tmp", file, null);
    }

    static string Plain(string s) { return Regex.Replace(s, "\\\\(.)", "$1"); }

    // 2 = the option exists (a..b is its value), 1 = the game is listed (a = start of its block), 3 = only the game list exists, 0 = unknown.
    static int Locate(string t, out int a, out int b)
    {
        a = b = 0;
        var path = new List<string>(); string key = null; int apps = -1, app = -1;
        for (int i = 0; i < t.Length; i++)
        {
            char ch = t[i];
            if (ch == '"')
            {
                int s = ++i; while (i < t.Length && t[i] != '"') i += t[i] == '\\' ? 2 : 1;
                if (i >= t.Length) return 0;
                if (key == null) { key = t.Substring(s, i - s); continue; }
                if (path.Count == 6 && app >= 0 && key.Equals("LaunchOptions", StringComparison.OrdinalIgnoreCase)) { a = s; b = i; return 2; }
                key = null;
            }
            else if (ch == '{')
            {
                path.Add(key ?? ""); key = null;
                bool inApps = path.Count >= 5 && AppsPath.Select((n, k) => n.Equals(path[k], StringComparison.OrdinalIgnoreCase)).All(x => x);
                if (inApps && path.Count == 5) apps = i + 1;
                if (inApps && path.Count == 6 && path[5] == AppId) app = i + 1;
            }
            else if (ch == '}')
            {
                if (path.Count == 6 && app >= 0) { a = app; return 1; }
                if (path.Count == 0) return 0;
                path.RemoveAt(path.Count - 1); key = null;
            }
        }
        if (path.Count != 0 || apps < 0) return 0;
        a = apps; return 3;
    }

    public static bool Up() { var p = Process.GetProcessesByName("steam"); foreach (var x in p) x.Dispose(); return p.Length > 0; }
}

class SetupWindow : Form
{
    readonly Label text = new Label(); readonly Button install = new Button(), remove = new Button(), play = new Button();
    string steam, game, file, option = ""; readonly string missing;

    public SetupWindow()
    {
        Text = "Cinder Vigil English"; Font = new Font("Segoe UI", 10f); AutoScaleDimensions = new SizeF(96, 96); AutoScaleMode = AutoScaleMode.Dpi;
        FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false; StartPosition = FormStartPosition.CenterScreen; ClientSize = new Size(560, 300);
        var title = new Label { Text = "Cinder Vigil English", Font = new Font("Segoe UI", 16f, FontStyle.Bold), Location = new Point(20, 14), AutoSize = true };
        text.Location = new Point(22, 60); text.Size = new Size(516, 170);
        install.SetBounds(22, 244, 170, 38); remove.SetBounds(202, 244, 130, 38); play.SetBounds(408, 244, 130, 38);
        remove.Text = "Remove"; play.Text = "Play";
        install.Click += (a, b) => Change(true); remove.Click += (a, b) => Change(false);
        play.Click += (a, b) => { Process.Start("steam://rungameid/" + SteamSettings.AppId); Close(); };
        Controls.AddRange(new Control[] { title, text, install, remove, play });
        string home = Path.GetDirectoryName(SteamSettings.Me);
        missing = string.Join(", ", new[] { "overrides.json", "layout-fix.js", "status-light.js", "names.json" }.Where(f => !File.Exists(Path.Combine(home, f))));
        Look();
    }

    void Look()
    {
        string problem = null; bool set = false, here = false;
        try
        {
            steam = SteamSettings.Folder(); game = steam == null ? null : SteamSettings.Game(steam); file = steam == null ? null : SteamSettings.UserFile(steam);
            option = file == null ? "" : SteamSettings.Read(file);
            set = option.IndexOf("CinderVigilEnglish.exe", StringComparison.OrdinalIgnoreCase) >= 0; here = option.IndexOf(SteamSettings.Me, StringComparison.OrdinalIgnoreCase) >= 0;
            problem = missing != "" ? "Some files are missing: " + missing + ".\nUnzip the whole folder first, then open this again."
                : steam == null || file == null ? "Steam was not found on this computer." : game == null ? "Cinder Vigil is not installed in Steam." : null;
        }
        catch (Exception e) { problem = "Steam's settings could not be read. " + e.Message; }
        text.Text = problem ?? "Game: " + game + "\nThis folder: " + Path.GetDirectoryName(SteamSettings.Me) + "\n\n"
            + (here ? "Installed. Start the game from Steam as usual.\nA light on the main menu shows whether the translation is working.\n\nIf you move this folder, open this window again and click Install."
                : (set ? "Steam still points to an old folder. Click Install to fix that." : "Not installed yet. Click Install.")
                + "\n\nSteam will close and reopen. Keep this folder afterwards: the game starts through it.\nSet the game's language to English.");
        install.Text = here ? "Installed" : "Install"; install.Enabled = problem == null && !here; remove.Enabled = file != null && set; play.Enabled = here && problem == null;
    }

    void Change(bool add)
    {
        try
        {
            if (Process.GetProcessesByName("AshenExpedition").Length > 0) { MessageBox.Show(this, "Close the game first.", Text); return; }
            bool was = SteamSettings.Up();
            if (was)
            {
                if (MessageBox.Show(this, "Steam has to close for a moment so the setting can be saved. Any downloads will pause.\n\nClose and reopen Steam now?", Text, MessageBoxButtons.OKCancel) != DialogResult.OK) return;
                Enabled = false; text.Text = "Waiting for Steam to close..."; Refresh();
                Process.Start(Path.Combine(steam, "steam.exe"), "-shutdown");
                for (int i = 0; i < 120 && SteamSettings.Up(); i++) { Thread.Sleep(500); Application.DoEvents(); }
                if (SteamSettings.Up()) throw new Exception("Steam did not close. Close it yourself, then try again.");
                Thread.Sleep(1500);
            }
            string old = SteamSettings.Read(file);
            SteamSettings.Write(file, add ? SteamSettings.With(old) : SteamSettings.Without(old));
            if (was) Process.Start(Path.Combine(steam, "steam.exe"));
        }
        catch (Exception e)
        {
            MessageBox.Show(this, e.Message + "\n\nYou can also do it by hand: in Steam, right-click Cinder Vigil > Properties > Launch Options, and paste this (it has been copied):\n\n" + SteamSettings.With(option), Text);
            try { Clipboard.SetText(SteamSettings.With(option)); } catch { }
        }
        Enabled = true; Look();
    }
}
