using System.IO;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;

namespace HiveIDE;

public static class SmokeProgram {
    [STAThread]
    public static int Main(string[] args) {
        try {
            var app = new Application();
            var window = new MainWindow();
            window.Show();
            window.Smoke(args[0]);
            window.Close();
            app.Shutdown();
            return 0;
        } catch (Exception error) {
            Console.Error.WriteLine(error);
            return 1;
        }
    }
}

public sealed partial class MainWindow {
    internal void Smoke(string output) {
        foreach (var populated in new[] { false, true }) {
            if (populated) {
                _notes.Add(new NoteItem(1, "", "open", "Smoke test idea", 0, 0, 1));
                _tasks.Add(new TaskItem(1, "Smoke test task", "working", "", "", 1));
                _rules.Add(new RuleItem(1, "Smoke test rule", "", ""));
                _facts.Add(new Fact("Facts", "smoke", "Fixture value"));
                _apps.Add(new AppItem("smoke", "Smoke app", "Fixture only"));
                _nodes.Add(new NodeItem("Test PC", "windows", 1));
            }
            foreach (var page in new[] { "ideas", "chat", "agents", "rules", "knowledge", "apps", "devices", "accounts" }) {
                _page = page == "ideas" ? "chat" : page;
                _dashboard = page != "chat";
                foreach (var size in new[] { (900, 600), (1240, 800) }) {
                    Width = size.Item1; Height = size.Item2;
                    Render(); UpdateLayout();
                    // Drain layout/render work; a swallowed dispatcher error must not count as PASS.
                    Dispatcher.Invoke(() => { }, DispatcherPriority.ApplicationIdle);
                    var content = (FrameworkElement)Content;
                    if (content.ActualWidth <= 0 || VisualTreeHelper.GetChildrenCount(content) == 0)
                        throw new Exception($"Missing content for {page}");
                    var bitmap = new RenderTargetBitmap((int)ActualWidth, (int)ActualHeight, 96, 96, PixelFormats.Pbgra32);
                    bitmap.Render(this);
                    var png = new PngBitmapEncoder(); png.Frames.Add(BitmapFrame.Create(bitmap));
                    var name = $"{(populated ? "populated" : "empty")}-{page}-{size.Item1}.png";
                    using (var file = File.Create(Path.Combine(output, name))) png.Save(file);
                    Console.WriteLine($"PASS render {name}");
                }
            }
        }
        _page = "chat"; _dashboard = false; Render();
        _composer.Text = "";
        if (_send.IsEnabled) throw new Exception("Blank message must disable Send");
        _composer.Text = "Smoke draft\nSecond line";
        if (!_send.IsEnabled || !_composer.Text.Contains('\n')) throw new Exception("Draft must enable Send and preserve newlines");
        _composer.Clear();
        Console.WriteLine("PASS: native window, 32 page/state/size renders and composer; live integrations untested");
    }
}
